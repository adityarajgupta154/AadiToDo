// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3ASUDKRFPB
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOAD_GUARD_KEY = 'ai-roadmap-chunk-reload-at';
const RELOAD_COOLDOWN_MS = 20_000;

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /ChunkLoadError/i.test(msg) ||
    /Cannot read properties of undefined \(reading '/i.test(msg) ||
    /Lazy chunk resolved without a default export/i.test(msg)
  );
}

export async function clearChunkCaches(): Promise<void> {
  if (typeof window === 'undefined') return;
  if ('caches' in window) {
    try {
      const names = await window.caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              name.includes('route-chunks') ||
              name.includes('lazy-chunks') ||
              name.includes('workbox')
          )
          .map((name) => window.caches.delete(name))
      );
    } catch {
      // Non-fatal cache clear error
    }
  }
  if ('serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update()));
    } catch {
      // Non-fatal SW update error
    }
  }
}

export async function triggerOneTimeChunkReload(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    const last = raw ? Number(raw) : 0;
    if (Number.isFinite(last) && Date.now() - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in private browsing
  }

  await clearChunkCaches();

  window.location.reload();
  return true;
}

/**
 * Retries transient Vite chunk import failures (e.g. during a PWA Service Worker swap)
 * and performs a guarded one-time reload to refresh stale index.html manifests.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async (): Promise<{ default: T }> => {
    const backoffMs = [250, 650];
    let lastError: unknown;

    for (let attempt = 0; attempt <= backoffMs.length; attempt += 1) {
      try {
        const mod = await factory();
        if (!mod || !mod.default) {
          throw new Error('Lazy chunk resolved without a default export');
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (!isChunkLoadError(err) || attempt === backoffMs.length) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, backoffMs[attempt]));
      }
    }

    if (isChunkLoadError(lastError) && navigator.onLine !== false) {
      const reloading = await triggerOneTimeChunkReload();
      if (reloading) {
        return new Promise<{ default: T }>(() => {});
      }
    }

    throw lastError;
  });
}
