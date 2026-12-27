// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZDMFW5L4UF
import type { Transition, Variants } from 'framer-motion';

export const REDUCE_ANIMATIONS_KEY = 'ai-roadmap-reduce-animations';
export const MOTION_CHANGE_EVENT = 'ai-roadmap-motion-change';

export const ANIMATION_DURATIONS = {
  fast: 0.16,
  normal: 0.24,
  slow: 0.38,
  countUp: 0.65,
} as const;

export const ANIMATION_EASINGS = {
  easeOut: [0.22, 1, 0.36, 1] as const,
  easeInOut: [0.4, 0, 0.2, 1] as const,
};

export const SPRING_CONFIGS = {
  snappy: { type: 'spring', stiffness: 420, damping: 30 } satisfies Transition,
  bouncy: { type: 'spring', stiffness: 440, damping: 22 } satisfies Transition,
  gentle: { type: 'spring', stiffness: 300, damping: 28 } satisfies Transition,
} as const;

export const MOTION_VARIANTS: Record<string, Variants> = {
  fadeSlideUp: {
    hidden: { opacity: 0, y: 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: ANIMATION_DURATIONS.slow, ease: ANIMATION_EASINGS.easeOut },
    },
  },
  staggerContainer: {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.045 },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: ANIMATION_DURATIONS.normal, ease: ANIMATION_EASINGS.easeOut },
    },
  },
  stampSlam: {
    hidden: { opacity: 0, scale: 1.75, rotate: -8 },
    visible: {
      opacity: 1,
      scale: 1,
      rotate: 0,
      transition: SPRING_CONFIGS.bouncy,
    },
  },
};

export function getReduceAnimationsPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pref = window.localStorage.getItem('ai-roadmap-animation-pref');
    if (pref === 'off') return true;
    if (pref === 'full' || pref === 'lite') return false;
    return window.localStorage.getItem(REDUCE_ANIMATIONS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setReduceAnimationsPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REDUCE_ANIMATIONS_KEY, enabled ? 'true' : 'false');
    window.localStorage.setItem('ai-roadmap-animation-pref', enabled ? 'off' : 'full');
  } catch {
    // Ignore storage errors
  }
  document.documentElement.classList.toggle('reduce-motion', enabled);
  window.dispatchEvent(new CustomEvent(MOTION_CHANGE_EVENT));
}

export function isEffectiveReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    getReduceAnimationsPreference() ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}
