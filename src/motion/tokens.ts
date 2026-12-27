// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LYWURMTICX
import type { Transition } from 'framer-motion';

export type FunLevel = 'full' | 'lite' | 'off';
export type AnimationLevel = FunLevel;
export type FunLevelPreference = 'auto' | FunLevel;

export const ANIMATION_PREF_KEY = 'ai-roadmap-animation-pref';
export const FPS_PROBE_CACHE_KEY = 'ai-roadmap-fps-probe';
export const FPS_OVERLAY_TOGGLE_EVENT = 'ai-roadmap-fps-overlay-toggle';
export const PAGE_FLIP_SOUND_KEY = 'ai-roadmap-page-flip-sound';

export function readPageFlipSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PAGE_FLIP_SOUND_KEY) === 'true';
  } catch {
    return false;
  }
}

export function writePageFlipSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAGE_FLIP_SOUND_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export const NOTEBOOK_DURATIONS = {
  instant: 0,
  lite: 0.15,
  tab: 0.18,
  highlighter: 0.18,
  stamp: 0.22,
  mobilePage: 0.24,
  desktopPage: 0.31,
  sticky: 0.26,
} as const;

export const NOTEBOOK_EASINGS = {
  paperSettle: [0.22, 1, 0.36, 1] as const,
  paperTurnOut: [0.4, 0, 0.7, 0.9] as const,
  highlighterSwipe: [0.16, 1, 0.3, 1] as const,
  stampSpring: { type: 'spring', stiffness: 460, damping: 26, mass: 0.75 } satisfies Transition,
} as const;

export function toggleFpsMeterOverlay(force?: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(FPS_OVERLAY_TOGGLE_EVENT, { detail: { force } }));
}
export const FPS_LOW_THRESHOLD = 40;
export const LITE_LOOP_FPS = 30;
export const FULL_LOOP_FPS = 60;

export const DURATIONS = {
  instant: 0,
  fast: 0.16,
  normal: 0.24,
  slow: 0.38,
  dramatic: 0.6,
  countUp: 0.65,
} as const;

export const EASINGS = {
  easeOut: [0.22, 1, 0.36, 1] as const,
  easeInOut: [0.4, 0, 0.2, 1] as const,
  comicSnap: [0.16, 1, 0.3, 1] as const,
  anticipate: [0.36, 0, 0.66, -0.56] as const,
} as const;

export const SPRINGS = {
  snappy: { type: 'spring', stiffness: 420, damping: 30 } satisfies Transition,
  bouncy: { type: 'spring', stiffness: 440, damping: 22 } satisfies Transition,
  gentle: { type: 'spring', stiffness: 300, damping: 28 } satisfies Transition,
  toyPop: { type: 'spring', stiffness: 520, damping: 20, mass: 0.9 } satisfies Transition,
  heavy: { type: 'spring', stiffness: 260, damping: 26, mass: 1.25 } satisfies Transition,
} as const;

export interface HardwareMotionSignals {
  prefersReducedMotion: boolean;
  hardwareConcurrency?: number | null;
  deviceMemory?: number | null;
  saveData?: boolean;
  measuredFps?: number | null;
}

/**
 * Resolves automatic FUN LEVEL from device, network Save-Data, reduced-motion & 1s FPS signals:
 * - "off"  if prefers-reduced-motion
 * - "lite" if CPU cores <= 4, RAM <= 4 GB, Save-Data is on, or FPS < 40
 * - "full" otherwise
 */
export function detectAutoFunLevel(signals: HardwareMotionSignals): FunLevel {
  if (signals.prefersReducedMotion) return 'off';

  const lowCpu =
    typeof signals.hardwareConcurrency === 'number' &&
    signals.hardwareConcurrency > 0 &&
    signals.hardwareConcurrency <= 4;

  const lowRam =
    typeof signals.deviceMemory === 'number' &&
    signals.deviceMemory > 0 &&
    signals.deviceMemory <= 4;

  const saveData = Boolean(signals.saveData);

  const lowFps =
    typeof signals.measuredFps === 'number' &&
    signals.measuredFps > 0 &&
    signals.measuredFps < FPS_LOW_THRESHOLD;

  if (lowCpu || lowRam || saveData || lowFps) {
    return 'lite';
  }

  return 'full';
}

export function readBrowserHardwareSignals(measuredFps: number | null = null): HardwareMotionSignals {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { prefersReducedMotion: false };
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return {
    prefersReducedMotion: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
    hardwareConcurrency: typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null,
    deviceMemory: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    saveData: Boolean(nav.connection?.saveData),
    measuredFps,
  };
}

export function readStoredFunPreference(): FunLevelPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(ANIMATION_PREF_KEY);
    if (raw === 'full' || raw === 'lite' || raw === 'off' || raw === 'auto') {
      return raw;
    }
    // Back-compat with older boolean reduce-animations flag
    if (window.localStorage.getItem('ai-roadmap-reduce-animations') === 'true') {
      return 'off';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export function writeStoredFunPreference(pref: FunLevelPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANIMATION_PREF_KEY, pref);
    window.localStorage.setItem('ai-roadmap-reduce-animations', pref === 'off' ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function readCachedFpsProbe(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(FPS_PROBE_CACHE_KEY);
    const num = raw ? Number(raw) : NaN;
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

/**
 * Lightweight 1-second requestAnimationFrame FPS sampler run once on first launch when mode is "auto".
 */
export function runFirstLaunchFpsProbe(durationMs = 1000): Promise<number> {
  const cached = readCachedFpsProbe();
  if (cached !== null) return Promise.resolve(cached);

  if (
    typeof window === 'undefined' ||
    typeof requestAnimationFrame !== 'function' ||
    typeof performance === 'undefined'
  ) {
    return Promise.resolve(60);
  }

  return new Promise((resolve) => {
    let frames = 0;
    const start = performance.now();

    const step = (now: number) => {
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= durationMs) {
        const fps = Math.max(1, Math.round((frames * 1000) / Math.max(1, elapsed)));
        try {
          window.sessionStorage.setItem(FPS_PROBE_CACHE_KEY, String(fps));
        } catch {
          // Ignore storage errors
        }
        resolve(fps);
        return;
      }
      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  });
}
