// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-47HCSRYBUC
import { createContext, useContext } from 'react';
import type { FunLevel, FunLevelPreference } from './tokens';

export interface MotionContextValue {
  /** User-selected setting ('auto' | 'full' | 'lite' | 'off') */
  preference: FunLevelPreference;
  /** Resolved effective runtime mode ('full' | 'lite' | 'off') */
  level: FunLevel;
  /** Hardware-detected automatic mode ignoring manual overrides */
  autoDetectedLevel: FunLevel;
  /** True when adaptive FPS monitor downgraded Auto Full -> Lite during slow scroll */
  adaptiveDowngraded: boolean;
  /** Result of first-launch 1s FPS probe (null until sampled) */
  fpsEstimate: number | null;
  /** True when tab is hidden (document.visibilityState === 'hidden') */
  isTabHidden: boolean;
  /** Convenience booleans */
  reduced: boolean;
  isFull: boolean;
  isLite: boolean;
  isOff: boolean;
  /** 1.0 in Full, 0.4 in Lite, 0 in Off */
  particleScale: number;
  setPreference: (next: FunLevelPreference) => void;
  restoreFullMotion: () => void;
  downgradeToSmoothMode: (toastText?: string) => void;
}

const DEFAULT_CONTEXT: MotionContextValue = {
  preference: 'auto',
  level: 'full',
  autoDetectedLevel: 'full',
  adaptiveDowngraded: false,
  fpsEstimate: null,
  isTabHidden: false,
  reduced: false,
  isFull: true,
  isLite: false,
  isOff: false,
  particleScale: 1,
  setPreference: () => {},
  restoreFullMotion: () => {},
  downgradeToSmoothMode: () => {},
};

export const MotionContext = createContext<MotionContextValue>(DEFAULT_CONTEXT);

export function useMotion(): MotionContextValue {
  return useContext(MotionContext);
}

/**
 * Returns effective runtime animation level ('full' | 'lite' | 'off').
 * Automatically returns 'off' when `prefers-reduced-motion: reduce` is active.
 */
export function useMotionLevel(): FunLevel {
  const { level, reduced } = useContext(MotionContext);
  return reduced ? 'off' : level;
}
