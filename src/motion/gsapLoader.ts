// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-GN2QQN7NLW
let configuredOnce = false;
let loadedScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger | null = null;

export function getLoadedScrollTrigger() {
  return loadedScrollTrigger;
}

export interface LoadedGsap {
  gsap: typeof import('gsap').default;
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger;
  Lenis?: typeof import('lenis').default;
}

/**
 * Lazy-loads GSAP + ScrollTrigger (and optional Lenis smooth scroll) only on routes that invoke it.
 * Registers plugins and applies mobile-safe `ignoreMobileResize: true` automatically.
 */
export async function loadGsapMotion(options: { withLenis?: boolean } = {}): Promise<LoadedGsap> {
  const [{ default: gsap }, { ScrollTrigger }, lenisMod] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    options.withLenis ? import('lenis') : Promise.resolve(null),
  ]);

  if (!configuredOnce) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    loadedScrollTrigger = ScrollTrigger;
    configuredOnce = true;
  }

  return {
    gsap,
    ScrollTrigger,
    Lenis: lenisMod?.default,
  };
}

/**
 * Calls ScrollTrigger.refresh() after web fonts and images finish loading so pinned bounds stay exact.
 */
export function bindScrollTriggerMediaRefresh(
  container: HTMLElement | null,
  onRefresh: () => void
): () => void {
  if (typeof window === 'undefined' || !container) return () => {};

  let active = true;
  const safeRefresh = () => {
    if (active) onRefresh();
  };

  void document.fonts?.ready?.then(safeRefresh).catch(() => {});

  const pendingImgs = Array.from(container.querySelectorAll('img')).filter((img) => !img.complete);
  for (const img of pendingImgs) {
    img.addEventListener('load', safeRefresh, { once: true });
  }

  return () => {
    active = false;
    for (const img of pendingImgs) {
      img.removeEventListener('load', safeRefresh);
    }
  };
}
