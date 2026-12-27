// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-45DXXXYOUA
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  getHapticsEnabled,
  isHapticsSupported,
  setHapticsEnabled as persistHapticsEnabled,
  triggerHaptic as fireHaptic,
  type HapticKind,
} from '@/utils/haptics';
import { FULL_LOOP_FPS, LITE_LOOP_FPS } from './tokens';
import { useMotion } from './useMotion';

export interface UseInViewOptions {
  threshold?: number | number[];
  rootMargin?: string;
  once?: boolean;
}

interface PooledObserverEntry {
  observer: IntersectionObserver;
  listeners: Map<Element, (isIntersecting: boolean) => void>;
}

const OBSERVER_POOL = new Map<string, PooledObserverEntry>();
let activeRafLoops = 0;

export function incrementRafLoopCount(): void {
  activeRafLoops += 1;
}

export function decrementRafLoopCount(): void {
  activeRafLoops = Math.max(0, activeRafLoops - 1);
}

export function getRafLoopCount(): number {
  return activeRafLoops;
}

export function getObserverTelemetry(): { poolBuckets: number; observedElements: number } {
  let observedElements = 0;
  for (const entry of OBSERVER_POOL.values()) {
    observedElements += entry.listeners.size;
  }
  return {
    poolBuckets: OBSERVER_POOL.size,
    observedElements,
  };
}

export function observeIntersectionPooled(
  el: Element,
  threshold: number | number[],
  rootMargin: string,
  onChange: (isIntersecting: boolean) => void
): () => void {
  const tKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);
  const key = `${tKey}|${rootMargin}`;

  let entry = OBSERVER_POOL.get(key);
  if (!entry) {
    const listeners = new Map<Element, (isIntersecting: boolean) => void>();
    const observer = new IntersectionObserver(
      (records) => {
        for (const rec of records) {
          const cb = listeners.get(rec.target);
          if (cb) cb(rec.isIntersecting);
        }
      },
      { threshold, rootMargin }
    );
    entry = { observer, listeners };
    OBSERVER_POOL.set(key, entry);
  }

  entry.listeners.set(el, onChange);
  entry.observer.observe(el);

  return () => {
    const current = OBSERVER_POOL.get(key);
    if (!current) return;
    current.listeners.delete(el);
    current.observer.unobserve(el);
    if (current.listeners.size === 0) {
      current.observer.disconnect();
      OBSERVER_POOL.delete(key);
    }
  };
}

/**
 * Tracks whether an element intersects the viewport and whether the page tab is active.
 * Reuses a shared IntersectionObserver per (threshold, rootMargin) pair so scrolling across
 * hundreds of elements never creates per-node observers or leaks observers on unmount.
 */
export function useInView<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  options: UseInViewOptions = {}
): { isInView: boolean; isVisibleAndActive: boolean } {
  const { threshold = 0.05, rootMargin = '0px', once = false } = options;
  const { isTabHidden } = useMotion();
  const [isInView, setIsInView] = useState(false);

  const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : String(threshold);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setIsInView(true), 0);
      return () => window.clearTimeout(id);
    }

    let unobserve: (() => void) | null = null;
    unobserve = observeIntersectionPooled(el, threshold, rootMargin, (intersecting) => {
      if (intersecting) {
        setIsInView(true);
        if (once && unobserve) {
          unobserve();
          unobserve = null;
        }
      } else if (!once) {
        setIsInView(false);
      }
    });

    return () => {
      unobserve?.();
      unobserve = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [once, ref, rootMargin, thresholdKey]);

  return {
    isInView,
    isVisibleAndActive: isInView && !isTabHidden,
  };
}

/**
 * Returns rAF-throttled 0..1 progress of an element moving through the viewport.
 * Layout reads happen strictly inside requestAnimationFrame while the target is near the viewport.
 */
export function useScrollProgress<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>
): number {
  const { level, isTabHidden } = useMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || level === 'off' || isTabHidden) return;

    let rafId = 0;
    let nearViewport = true;

    const measure = () => {
      rafId = 0;
      const target = ref.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const total = vh + rect.height;
      const raw = total > 0 ? (vh - rect.top) / total : 0;
      const clamped = Math.min(1, Math.max(0, Number(raw.toFixed(4))));
      setProgress((prev) => (Math.abs(prev - clamped) < 0.002 ? prev : clamped));
    };

    const schedule = () => {
      if (!nearViewport || rafId) return;
      rafId = window.requestAnimationFrame(measure);
    };

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          nearViewport = Boolean(entries[0]?.isIntersecting);
          if (nearViewport) schedule();
        },
        { rootMargin: '120px 0px' }
      );
      io.observe(el);
    }

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      io?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isTabHidden, level, ref]);

  return level === 'off' ? 1 : progress;
}

export interface UseMagneticOptions {
  strength?: number;
  disabled?: boolean;
}

/**
 * Subtle magnetic pointer attraction (GPU transform only; auto-disabled in Lite/Off/touch).
 */
export function useMagnetic<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  options: UseMagneticOptions = {}
): void {
  const { strength = 0.22, disabled = false } = options;
  const { level } = useMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled || level !== 'full') return;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;

    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      el.style.willChange = 'transform';
      el.style.transition = 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };

    const handleLeave = () => {
      el.style.transition = 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = 'translate3d(0, 0, 0)';
      el.style.willChange = 'auto';
    };

    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
    return () => {
      el.removeEventListener('mousemove', handleMove);
      el.removeEventListener('mouseleave', handleLeave);
      el.style.transform = '';
      el.style.willChange = 'auto';
    };
  }, [disabled, level, ref, strength]);
}

export interface UseTiltOptions {
  maxTilt?: number;
  enableDeviceOrientation?: boolean;
}

export type OrientationPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

/**
 * Desktop pointer 3D perspective tilt + optional mobile DeviceOrientation tilt (with iOS permission flow).
 */
export function useTilt<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  options: UseTiltOptions = {}
): {
  tilt: { rotateX: number; rotateY: number };
  permissionState: OrientationPermissionState;
  requestOrientationPermission: () => Promise<boolean>;
} {
  const { maxTilt = 7, enableDeviceOrientation = false } = options;
  const { level, isTabHidden } = useMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [permissionState, setPermissionState] = useState<OrientationPermissionState>(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return 'unsupported';
    }
    const req = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission;
    return typeof req === 'function' ? 'prompt' : 'granted';
  });

  const requestOrientationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setPermissionState('unsupported');
      return false;
    }
    const req = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission;
    if (typeof req !== 'function') {
      setPermissionState('granted');
      return true;
    }
    try {
      const res = await req();
      const granted = res === 'granted';
      setPermissionState(granted ? 'granted' : 'denied');
      return granted;
    } catch {
      setPermissionState('denied');
      return false;
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || level === 'off' || isTabHidden) return;

    const cap = level === 'lite' ? maxTilt * 0.45 : maxTilt;
    const finePointer = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);

    if (finePointer) {
      const onMove = (e: MouseEvent) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rx = Number((-ny * cap * 2).toFixed(2));
        const ry = Number((nx * cap * 2).toFixed(2));
        el.style.willChange = 'transform';
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        setTilt({ rotateX: rx, rotateY: ry });
      };

      const onLeave = () => {
        el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
        el.style.willChange = 'auto';
        setTilt({ rotateX: 0, rotateY: 0 });
      };

      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
      return () => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
        el.style.transform = '';
        el.style.willChange = 'auto';
      };
    }

    if (
      enableDeviceOrientation &&
      level === 'full' &&
      permissionState === 'granted' &&
      'DeviceOrientationEvent' in window
    ) {
      let rafId = 0;
      let latestBeta = 0;
      let latestGamma = 0;

      const applyOrientation = () => {
        rafId = 0;
        const rx = Math.max(-cap, Math.min(cap, Number(((latestBeta - 30) * 0.2).toFixed(2))));
        const ry = Math.max(-cap, Math.min(cap, Number((latestGamma * 0.25).toFixed(2))));
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        setTilt({ rotateX: rx, rotateY: ry });
      };

      const onOrient = (ev: DeviceOrientationEvent) => {
        latestBeta = ev.beta ?? 30;
        latestGamma = ev.gamma ?? 0;
        if (!rafId) rafId = window.requestAnimationFrame(applyOrientation);
      };

      window.addEventListener('deviceorientation', onOrient, { passive: true });
      return () => {
        window.removeEventListener('deviceorientation', onOrient);
        if (rafId) window.cancelAnimationFrame(rafId);
        el.style.transform = '';
      };
    }
  }, [enableDeviceOrientation, isTabHidden, level, maxTilt, permissionState, ref]);

  return {
    tilt: level === 'off' ? { rotateX: 0, rotateY: 0 } : tilt,
    permissionState,
    requestOrientationPermission,
  };
}

export type MotionHapticKind = HapticKind | 'bounce' | 'error';

/**
 * Shared React hook for Web Vibration patterns honoring user preferences and reduced/off motion.
 */
export function useHaptics() {
  const { level } = useMotion();
  const [enabled, setEnabledState] = useState<boolean>(() => getHapticsEnabled());

  const setEnabled = useCallback((next: boolean) => {
    persistHapticsEnabled(next);
    setEnabledState(next);
  }, []);

  const vibrate = useCallback(
    (kind: MotionHapticKind = 'tap') => {
      if (!enabled || !isHapticsSupported() || level === 'off') return;
      if (kind === 'bounce') {
        try {
          navigator.vibrate([10, 26, 12]);
        } catch {
          // ignore
        }
        return;
      }
      if (kind === 'error') {
        try {
          navigator.vibrate([22, 35, 22]);
        } catch {
          // ignore
        }
        return;
      }
      fireHaptic(kind);
    },
    [enabled, level]
  );

  return {
    isSupported: isHapticsSupported(),
    enabled,
    setEnabled,
    vibrate,
    triggerHaptic: vibrate,
  };
}

/**
 * Throttled animation loop for particles/canvases that automatically pauses when tab is hidden
 * or element is off-screen, caps to 30fps on Lite mode, and halts in Off mode.
 */
export function useAnimationLoop<T extends HTMLElement = HTMLElement>(
  callback: (deltaMs: number, nowMs: number) => void,
  options: {
    ref?: RefObject<T | null>;
    enabled?: boolean;
    liteFps?: number;
    fullFps?: number;
  } = {}
): void {
  const { ref, enabled = true, liteFps = LITE_LOOP_FPS, fullFps = FULL_LOOP_FPS } = options;
  const { level, isTabHidden } = useMotion();
  const cbRef = useRef(callback);
  const fallbackRef = useRef<T | null>(null);

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  const inViewResult = useInView(ref ?? fallbackRef);
  const visible = ref ? inViewResult.isInView : true;

  useEffect(() => {
    if (!enabled || level === 'off' || isTabHidden || !visible) return;

    const targetFps = level === 'lite' ? liteFps : fullFps;
    const minIntervalMs = 1000 / Math.max(1, targetFps);
    let rafId = 0;
    let lastTick = performance.now();

    const frame = (now: number) => {
      const elapsed = now - lastTick;
      if (elapsed >= minIntervalMs - 1) {
        lastTick = now - (elapsed % minIntervalMs);
        cbRef.current(elapsed, now);
      }
      rafId = window.requestAnimationFrame(frame);
    };

    incrementRafLoopCount();
    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      decrementRafLoopCount();
    };
  }, [enabled, fullFps, isTabHidden, level, liteFps, visible]);
}
