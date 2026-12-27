// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DODNP5MHZJ
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'framer-motion';

const loadMotionFeatures = () =>
  new Promise<typeof import('./motionFeatures').default>((resolve) => {
    const load = () => {
      void import('./motionFeatures').then((mod) => resolve(mod.default));
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(load, { timeout: 220 });
    } else {
      globalThis.setTimeout(load, 120);
    }
  });
import { MOTION_CHANGE_EVENT } from '@/utils/motion';
import { decrementRafLoopCount, incrementRafLoopCount } from './hooks';
import {
  detectAutoFunLevel,
  FPS_LOW_THRESHOLD,
  readBrowserHardwareSignals,
  readCachedFpsProbe,
  readStoredFunPreference,
  runFirstLaunchFpsProbe,
  writeStoredFunPreference,
  type FunLevel,
  type FunLevelPreference,
} from './tokens';
import { MotionContext, type MotionContextValue } from './useMotion';

export function MotionProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<FunLevelPreference>(() =>
    readStoredFunPreference()
  );
  const [fpsEstimate, setFpsEstimate] = useState<number | null>(() => readCachedFpsProbe());
  const [adaptiveDowngraded, setAdaptiveDowngraded] = useState(false);
  const [osReduced, setOsReduced] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false
  );
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMqChange = () => setOsReduced(Boolean(mq?.matches));
    onMqChange();
    mq?.addEventListener('change', onMqChange);

    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    const onExternalMotionChange = () => {
      setPreferenceState(readStoredFunPreference());
    };
    window.addEventListener(MOTION_CHANGE_EVENT, onExternalMotionChange);

    return () => {
      mq?.removeEventListener('change', onMqChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(MOTION_CHANGE_EVENT, onExternalMotionChange);
    };
  }, []);

  // Run non-blocking 1-second FPS probe once on first launch when preference is 'auto'
  useEffect(() => {
    if (preference !== 'auto' || osReduced || fpsEstimate !== null) return;
    let cancelled = false;
    void runFirstLaunchFpsProbe(1000).then((fps) => {
      if (!cancelled) setFpsEstimate(fps);
    });
    return () => {
      cancelled = true;
    };
  }, [fpsEstimate, osReduced, preference]);

  const autoDetectedLevel = useMemo(() => {
    const signals = readBrowserHardwareSignals(fpsEstimate);
    return detectAutoFunLevel({ ...signals, prefersReducedMotion: osReduced });
  }, [fpsEstimate, osReduced]);

  const baseAutoLevel = osReduced ? 'off' : autoDetectedLevel;
  const effectiveAutoLevel: FunLevel =
    adaptiveDowngraded && baseAutoLevel === 'full' ? 'lite' : baseAutoLevel;

  const level: FunLevel = osReduced
    ? 'off'
    : preference === 'auto'
      ? effectiveAutoLevel
      : preference;

  // Adaptive FPS guard: monitors scroll bursts in Auto+Full mode without running an idle loop.
  // If sustained scroll FPS drops below 40 FPS for ~2.2s+, shifts down to Lite with a notification.
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      osReduced ||
      preference !== 'auto' ||
      adaptiveDowngraded ||
      baseAutoLevel !== 'full' ||
      isTabHidden
    ) {
      return;
    }

    let rafId = 0;
    let stopTimerId = 0;
    let totalFrames = 0;
    let totalActiveMs = 0;
    let lastFrameMs = 0;
    let sampling = false;

    const stopSampling = () => {
      if (!sampling) return;
      sampling = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        decrementRafLoopCount();
      }
    };

    const tick = (now: number) => {
      if (!sampling) return;
      if (lastFrameMs > 0) {
        const dt = now - lastFrameMs;
        // Ignore tab-switch spikes > 250ms
        if (dt > 0 && dt < 250) {
          totalActiveMs += dt;
          totalFrames += 1;
        }
      }
      lastFrameMs = now;

      if (totalActiveMs >= 2200 && totalFrames >= 24) {
        const avgFps = (totalFrames * 1000) / totalActiveMs;
        if (avgFps < FPS_LOW_THRESHOLD) {
          stopSampling();
          setAdaptiveDowngraded(true);
          void import('@/components/ui/Toast').then(({ useToastStore }) => {
            useToastStore
              .getState()
              .push('Smooth mode turned on (Lite animations for steadier FPS).', 'info', 5500);
          });
          return;
        }
        // Reset rolling window if FPS stayed healthy
        totalFrames = 0;
        totalActiveMs = 0;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startBurst = () => {
      if (stopTimerId) window.clearTimeout(stopTimerId);
      stopTimerId = window.setTimeout(stopSampling, 1200);
      if (!sampling) {
        sampling = true;
        lastFrameMs = 0;
        incrementRafLoopCount();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('scroll', startBurst, { passive: true });
    window.addEventListener('wheel', startBurst, { passive: true });
    window.addEventListener('touchmove', startBurst, { passive: true });

    return () => {
      window.removeEventListener('scroll', startBurst);
      window.removeEventListener('wheel', startBurst);
      window.removeEventListener('touchmove', startBurst);
      if (stopTimerId) window.clearTimeout(stopTimerId);
      stopSampling();
    };
  }, [adaptiveDowngraded, baseAutoLevel, isTabHidden, osReduced, preference]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', level === 'off');
    root.classList.toggle('motion-lite', level === 'lite');
    root.classList.toggle('motion-paused', isTabHidden || level === 'off');
    root.dataset.funLevel = level;
  }, [isTabHidden, level]);

  const setPreference = useCallback((next: FunLevelPreference) => {
    setAdaptiveDowngraded(false);
    writeStoredFunPreference(next);
    setPreferenceState(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MOTION_CHANGE_EVENT));
    }
  }, []);

  const restoreFullMotion = useCallback(() => {
    setAdaptiveDowngraded(false);
  }, []);

  const downgradeToSmoothMode = useCallback(
    (toastText = 'Smooth mode on') => {
      if (osReduced || preference !== 'auto' || adaptiveDowngraded) return;
      setAdaptiveDowngraded(true);
      void import('@/components/ui/Toast').then(({ useToastStore }) => {
        useToastStore.getState().push(toastText, 'info', 4500);
      });
    },
    [adaptiveDowngraded, osReduced, preference]
  );

  const value = useMemo<MotionContextValue>(
    () => ({
      preference,
      level,
      autoDetectedLevel,
      adaptiveDowngraded,
      fpsEstimate,
      isTabHidden,
      reduced: level === 'off',
      isFull: level === 'full',
      isLite: level === 'lite',
      isOff: level === 'off',
      particleScale: level === 'full' ? 1 : level === 'lite' ? 0.4 : 0,
      setPreference,
      restoreFullMotion,
      downgradeToSmoothMode,
    }),
    [
      adaptiveDowngraded,
      autoDetectedLevel,
      downgradeToSmoothMode,
      fpsEstimate,
      isTabHidden,
      level,
      preference,
      restoreFullMotion,
      setPreference,
    ]
  );

  return (
    <MotionContext.Provider value={value}>
      <LazyMotion features={loadMotionFeatures}>
        <MotionConfig reducedMotion={level === 'off' ? 'always' : 'user'}>
          {children}
        </MotionConfig>
      </LazyMotion>
    </MotionContext.Provider>
  );
}
