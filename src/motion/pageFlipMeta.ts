// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5N3WLSFEWS
import { SIDEBAR_NAV_ITEMS } from '@/components/layout/navItems';

export type FlipDirection = 'forward' | 'backward' | 'fade' | 'none';

/**
 * Central tuning table for the N1b True Notebook Page-Flip.
 * Adjust duration / perspective / lift here to tune feel across the whole app.
 */
export const PAGE_FLIP_CONFIG = {
  desktopDurationMs: 720,
  mobileDurationMs: 520,
  liteDurationMs: 260,
  fadeDurationMs: 200,
  interruptDurationMs: 70,
  desktopPerspectivePx: 1800,
  mobilePerspectivePx: 1200,
  maxLiftZPx: 10,
  mobileMaxLiftZPx: 4,
  maxSkewDeg: 0,
  minScaleY: 1,
  easing: 'cubic-bezier(0.42, 0, 0.25, 1)',
  fpsDowngradeThreshold: 45,
  consecutiveSlowFlipsToDowngrade: 2,
} as const;

export function resolveNavIndex(pathname: string): number {
  const idx = SIDEBAR_NAV_ITEMS.findIndex((item) => item.match(pathname));
  return idx;
}

export function resolveRouteDepth(pathname: string): number {
  if (pathname === '/' || pathname === '/app' || pathname === '/dashboard') return 0;
  if (pathname.startsWith('/week/')) return 3;
  if (pathname.startsWith('/month/')) return 2;
  if (pathname.startsWith('/roadmap/a2z')) return 2;
  if (pathname.startsWith('/roadmap')) return 1;
  return 1;
}

export function resolveRouteTitle(pathname: string): string {
  if (pathname.startsWith('/week/')) {
    const n = pathname.split('/')[2] ?? '';
    return `Week ${n} — AI Roadmap`;
  }
  if (pathname.startsWith('/month/')) {
    const n = pathname.split('/')[2] ?? '';
    return `Month ${n} — AI Roadmap`;
  }
  if (pathname.startsWith('/roadmap/a2z')) return "Striver's A2Z Sheet — AI Roadmap";
  const match = SIDEBAR_NAV_ITEMS.find((item) => item.match(pathname));
  return match ? `${match.label} — AI Roadmap` : 'AI Roadmap';
}

export function isFadeOnlyRoute(pathname: string): boolean {
  return pathname === '/login' || pathname === '/404';
}

/**
 * Computes notebook flip direction from the 9-section nav order & parent/child depth.
 * - Initial load (`prevPath === null`) or same pathname (hash/query/tab change) -> 'none'
 * - Unknown/equal order or login/404 -> 'fade'
 * - Higher index or deeper path (`Roadmap -> Month -> Week`) -> 'forward'
 * - Lower index, shallower path, or browser POP back -> 'backward'
 */
export function computeFlipDirection(
  prevPath: string | null,
  nextPath: string,
  navType: string
): FlipDirection {
  if (!prevPath || prevPath === nextPath) return 'none';
  if (isFadeOnlyRoute(prevPath) || isFadeOnlyRoute(nextPath)) return 'fade';

  const prevIdx = resolveNavIndex(prevPath);
  const nextIdx = resolveNavIndex(nextPath);
  if (prevIdx < 0 || nextIdx < 0) return 'fade';

  const prevDepth = resolveRouteDepth(prevPath);
  const nextDepth = resolveRouteDepth(nextPath);

  if (prevIdx === nextIdx) {
    if (nextDepth > prevDepth) return 'forward';
    if (nextDepth < prevDepth) return 'backward';
    if (prevPath !== nextPath) return navType === 'POP' ? 'backward' : 'forward';
    return 'none';
  }

  if (navType === 'POP' && nextIdx < prevIdx) return 'backward';
  return nextIdx > prevIdx ? 'forward' : 'backward';
}

export interface FlipMetricsSnapshot {
  direction: FlipDirection;
  durationMs: number;
  avgFps: number;
  worstFrameMs: number;
  frames: number;
}
