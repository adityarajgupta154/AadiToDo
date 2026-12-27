// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2BMHBICY5F
import type { MonthNumber } from '@/components/ui';

/**
 * WCAG AA (>= 5.0:1 on #FFFFFF and >= 5.0:1 behind white text) accent shades for landing badges/headings.
 */
export const AA_LANDING_MONTH_HEX: Record<MonthNumber, string> = {
  1: '#C81E35', // Crimson red (~5.37:1)
  2: '#A14B07', // Deep amber-gold (~5.75:1)
  3: '#1D4ED8', // Royal blue (~6.73:1)
  4: '#6D28D9', // Deep purple (~7.19:1)
  5: '#15803D', // Emerald green (~5.02:1)
  6: '#0E7490', // Deep cyan-teal (~5.38:1)
};
