// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WLH7HRZZCC
import { isEffectiveReducedMotion } from './motion';

const COLORS = ['#D7263D', '#F5B301', '#3B82F6', '#34A853', '#7C3AED', '#22B8CF'];

function fireConfetti(options: Record<string, unknown>): void {
  if (typeof window === 'undefined' || isEffectiveReducedMotion()) return;
  void import('canvas-confetti').then(({ default: confetti }) => {
    confetti({
      disableForReducedMotion: true,
      ...options,
    });
  });
}

export function triggerWeekConfetti(): void {
  fireConfetti({
    particleCount: 75,
    spread: 72,
    scalar: 1.06,
    drift: 0.12,
    flat: false,
    origin: { y: 0.65 },
    colors: COLORS,
  });
}

export function triggerMonthConfetti(): void {
  if (typeof window === 'undefined' || isEffectiveReducedMotion()) return;
  fireConfetti({
    particleCount: 65,
    angle: 60,
    spread: 66,
    scalar: 1.08,
    flat: false,
    origin: { x: 0.15, y: 0.65 },
    colors: COLORS,
  });
  window.setTimeout(() => {
    fireConfetti({
      particleCount: 65,
      angle: 120,
      spread: 66,
      scalar: 1.08,
      flat: false,
      origin: { x: 0.85, y: 0.65 },
      colors: COLORS,
    });
  }, 160);
}

/**
 * Lightweight golden-red confetti particle spray for XP gain / level milestones.
 */
export function triggerXpGainParticles(): void {
  fireConfetti({
    particleCount: 22,
    spread: 52,
    startVelocity: 26,
    scalar: 0.78,
    flat: false,
    origin: { x: 0.82, y: 0.18 },
    colors: ['#F5B301', '#D7263D', '#3B82F6'],
  });
}

export function triggerFireworksCelebration(): void {
  if (typeof window === 'undefined' || isEffectiveReducedMotion()) return;
  triggerMonthConfetti();
  window.setTimeout(() => {
    fireConfetti({
      particleCount: 55,
      angle: 90,
      spread: 95,
      origin: { x: 0.5, y: 0.45 },
      colors: COLORS,
    });
  }, 340);
}
