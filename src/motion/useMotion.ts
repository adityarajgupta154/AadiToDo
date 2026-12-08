import { createContext, useContext } from 'react';
import type { FunLevel, FunLevelPreference } from './tokens';

export interface MotionContextValue {
  /** User-selected setting ('auto' | 'full' | 'lite' | 'off') */
  preference: FunLevelPreference;
  /** Resolved effective runtime mode ('full' | 'lite' | 'off') */
  level: FunLevel;
  /** Hardware-detected automatic mode ignoring manual overrides */
  autoDetectedLevel: FunLevel;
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
}

const DEFAULT_CONTEXT: MotionContextValue = {
  preference: 'auto',
  level: 'full',
  autoDetectedLevel: 'full',
  fpsEstimate: null,
  isTabHidden: false,
  reduced: false,
  isFull: true,
  isLite: false,
  isOff: false,
  particleScale: 1,
  setPreference: () => {},
};

export const MotionContext = createContext<MotionContextValue>(DEFAULT_CONTEXT);

export function useMotion(): MotionContextValue {
  return useContext(MotionContext);
}
