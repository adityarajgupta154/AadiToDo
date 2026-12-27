// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IOSPFXX7EO
interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

const PREFETCHED_ROUTES = new Set<string>();

function shouldSkipPrefetch(): boolean {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  if (conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g') return true;
  return false;
}

function normalizeRouteKey(to: string): string {
  const clean = to.split('#')[0]?.split('?')[0] ?? '/';
  if (clean.startsWith('/roadmap/a2z')) return '/roadmap/a2z';
  if (clean.startsWith('/roadmap')) return '/roadmap';
  if (clean.startsWith('/dsa')) return '/dsa';
  if (clean.startsWith('/practice')) return '/practice';
  if (clean.startsWith('/projects')) return '/projects';
  if (clean.startsWith('/log')) return '/log';
  if (clean.startsWith('/analytics')) return '/analytics';
  if (clean.startsWith('/resources')) return '/resources';
  if (clean.startsWith('/settings')) return '/settings';
  return '/';
}

const ROUTE_LOADERS: Record<string, () => Promise<unknown>> = {
  '/': () => import('@/features/dashboard/DashboardPage'),
  '/roadmap': () => import('@/features/roadmap/RoadmapPage'),
  '/roadmap/a2z': () => import('@/features/a2z/A2zSheetPage'),
  '/dsa': () => import('@/features/dsa/DsaPage'),
  '/practice': () => import('@/features/practice/PracticePage'),
  '/projects': () => import('@/features/projects/ProjectsPage'),
  '/log': () => import('@/features/log/LogPage'),
  '/analytics': () => import('@/features/analytics/AnalyticsPage'),
  '/resources': () => import('@/features/resources/ResourcesPage'),
  '/settings': () => import('@/features/settings/SettingsPage'),
};

/**
 * Prefetches a lazy route chunk once when network conditions permit (`!saveData`, >= 3G).
 */
export function prefetchRoute(to: string): void {
  if (shouldSkipPrefetch()) return;
  const key = normalizeRouteKey(to);
  if (PREFETCHED_ROUTES.has(key)) return;
  const loader = ROUTE_LOADERS[key];
  if (!loader) return;
  PREFETCHED_ROUTES.add(key);
  void loader().catch(() => {
    PREFETCHED_ROUTES.delete(key);
  });
}

/**
 * Schedules idle prefetch for at most 1-2 likely next destinations after first paint.
 */
export function scheduleIdlePrefetch(routes: readonly string[]): () => void {
  if (typeof window === 'undefined' || shouldSkipPrefetch()) return () => {};
  const targets = routes.slice(0, 2);
  let cancelled = false;

  const run = () => {
    if (cancelled) return;
    targets.forEach((r) => prefetchRoute(r));
  };

  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, { timeout: 1800 });
    return () => {
      cancelled = true;
      window.cancelIdleCallback(id);
    };
  }

  const timerId = globalThis.setTimeout(run, 1200);
  return () => {
    cancelled = true;
    globalThis.clearTimeout(timerId);
  };
}
