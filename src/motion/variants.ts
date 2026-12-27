// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-334YGRGVFB
import type { Variants } from 'framer-motion';
import {
  DURATIONS,
  EASINGS,
  NOTEBOOK_DURATIONS,
  NOTEBOOK_EASINGS,
  SPRINGS,
  type FunLevel,
} from './tokens';

/* ==========================================================================
   Notebook / Sketchbook Motion Variants (DESIGN.md Section 9 / Task N1)
   GPU-composited transform + opacity only.
   ========================================================================== */

export const pageIn: Variants = {
  hidden: (dir: number = 1) => ({
    opacity: 0.25,
    x: dir >= 0 ? 22 : -22,
    rotateY: dir >= 0 ? 5 : -5,
    scale: 0.992,
  }),
  visible: {
    opacity: 1,
    x: 0,
    rotateY: 0,
    scale: 1,
    transition: {
      duration: NOTEBOOK_DURATIONS.desktopPage,
      ease: NOTEBOOK_EASINGS.paperSettle,
    },
  },
};

export const pageOut: Variants = {
  visible: { opacity: 1, x: 0, rotateY: 0 },
  exit: (dir: number = 1) => ({
    opacity: 0,
    x: dir >= 0 ? -18 : 18,
    rotateY: dir >= 0 ? -14 : 14,
    transition: {
      duration: NOTEBOOK_DURATIONS.desktopPage * 0.85,
      ease: NOTEBOOK_EASINGS.paperTurnOut,
    },
  }),
};

export const tabSwap: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: NOTEBOOK_DURATIONS.tab,
      ease: NOTEBOOK_EASINGS.paperSettle,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: NOTEBOOK_DURATIONS.lite },
  },
};

export const stampPop: Variants = {
  hidden: { opacity: 0, scale: 1.35, rotate: -6 },
  visible: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: NOTEBOOK_EASINGS.stampSpring,
  },
};

export const inkFill: Variants = {
  hidden: { scaleX: 0, originX: 0 },
  visible: {
    scaleX: 1,
    originX: 0,
    transition: {
      duration: NOTEBOOK_DURATIONS.highlighter,
      ease: NOTEBOOK_EASINGS.highlighterSwipe,
    },
  },
};

export const stickyDrop: Variants = {
  hidden: { opacity: 0, y: -10, rotate: -3, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    rotate: -1,
    scale: 1,
    transition: {
      duration: NOTEBOOK_DURATIONS.sticky,
      ease: NOTEBOOK_EASINGS.paperSettle,
    },
  },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATIONS.slow, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeInOut },
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: SPRINGS.bouncy,
  },
  exit: {
    opacity: 0,
    scale: 0.94,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeInOut },
  },
};

export const stagger = {
  container: (delayStep = 0.045): Variants => ({
    hidden: {},
    visible: {
      transition: { staggerChildren: delayStep },
    },
  }),
  item: {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: DURATIONS.normal, ease: EASINGS.easeOut },
    },
  } satisfies Variants,
};

export const pushIn: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: DURATIONS.slow, ease: EASINGS.comicSnap },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: -12,
    transition: { duration: DURATIONS.fast },
  },
};

export const pushOut: Variants = {
  hidden: { opacity: 0, scale: 1.06 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATIONS.normal, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    scale: 1.05,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeInOut },
  },
};

export const stampSlam: Variants = {
  hidden: { opacity: 0, scale: 1.75, rotate: -8 },
  visible: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: SPRINGS.bouncy,
  },
};

const LITE_OVERRIDES: Record<'fadeUp' | 'scaleIn' | 'pushIn' | 'pushOut' | 'staggerItem' | 'stampSlam', Variants> = {
  fadeUp: {
    hidden: { opacity: 0, y: 6 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
    },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.97 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
    },
  },
  pushIn: {
    hidden: { opacity: 0, y: 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
    },
  },
  pushOut: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: DURATIONS.fast },
    },
  },
  staggerItem: {
    hidden: { opacity: 0, y: 4 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
    },
  },
  stampSlam: {
    hidden: { opacity: 0, scale: 1.15 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
    },
  },
};

const OFF_VARIANTS: Variants = {
  hidden: { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    rotate: 0,
    transition: { duration: 0 },
  },
  exit: { opacity: 1, transition: { duration: 0 } },
};

export type MotionPresetName = keyof typeof LITE_OVERRIDES;

const FULL_MAP: Record<MotionPresetName, Variants> = {
  fadeUp,
  scaleIn,
  pushIn,
  pushOut,
  staggerItem: stagger.item,
  stampSlam,
};

export function resolveVariantsForLevel(preset: MotionPresetName, level: FunLevel): Variants {
  if (level === 'off') return OFF_VARIANTS;
  if (level === 'lite') return LITE_OVERRIDES[preset];
  return FULL_MAP[preset];
}
