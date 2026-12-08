import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { MOTION_CHANGE_EVENT } from '@/utils/motion';
import {
  detectAutoFunLevel,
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

  const level: FunLevel = osReduced
    ? 'off'
    : preference === 'auto'
      ? autoDetectedLevel
      : preference;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', level === 'off');
    root.classList.toggle('motion-lite', level === 'lite');
    root.classList.toggle('motion-paused', isTabHidden || level === 'off');
    root.dataset.funLevel = level;
  }, [isTabHidden, level]);

  const setPreference = useCallback((next: FunLevelPreference) => {
    writeStoredFunPreference(next);
    setPreferenceState(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MOTION_CHANGE_EVENT));
    }
  }, []);

  const value = useMemo<MotionContextValue>(
    () => ({
      preference,
      level,
      autoDetectedLevel,
      fpsEstimate,
      isTabHidden,
      reduced: level === 'off',
      isFull: level === 'full',
      isLite: level === 'lite',
      isOff: level === 'off',
      particleScale: level === 'full' ? 1 : level === 'lite' ? 0.4 : 0,
      setPreference,
    }),
    [autoDetectedLevel, fpsEstimate, isTabHidden, level, preference, setPreference]
  );

  return (
    <MotionContext.Provider value={value}>
      <MotionConfig reducedMotion={level === 'off' ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </MotionContext.Provider>
  );
}
