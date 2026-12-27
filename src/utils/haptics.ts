// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WOCJOD5LRF
const HAPTICS_STORAGE_KEY = 'ai-roadmap-haptics';

export type HapticKind = 'tap' | 'complete' | 'milestone';

const HAPTIC_PATTERNS: Record<HapticKind, number | number[]> = {
  tap: 8,
  complete: 14,
  milestone: [16, 40, 24],
};

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function getHapticsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(HAPTICS_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors in private browsing
  }
}

/**
 * Triggers optional subtle vibration feedback via the Web Vibration API when enabled.
 */
export function triggerHaptic(kind: HapticKind = 'complete'): void {
  if (!isHapticsSupported() || !getHapticsEnabled()) return;

  try {
    navigator.vibrate(HAPTIC_PATTERNS[kind]);
  } catch {
    // Ignore vibration blocked errors
  }
}
