// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-D37GKTYT24
import { useEffect, useState } from 'react';
import {
  getReduceAnimationsPreference,
  MOTION_CHANGE_EVENT,
} from '@/utils/motion';

export type BreakpointName = 'base' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const BREAKPOINTS: Array<{ name: BreakpointName; minWidth: number }> = [
  { name: '2xl', minWidth: 1536 },
  { name: 'xl', minWidth: 1280 },
  { name: 'lg', minWidth: 1024 },
  { name: 'md', minWidth: 768 },
  { name: 'sm', minWidth: 640 },
  { name: 'xs', minWidth: 375 },
];

function resolveBreakpoint(width: number): BreakpointName {
  for (const bp of BREAKPOINTS) {
    if (width >= bp.minWidth) return bp.name;
  }
  return 'base';
}

/**
 * Tracks the active Tailwind breakpoint matching tailwind.config.ts screens.
 */
export function useBreakpoint(): BreakpointName {
  const [bp, setBp] = useState<BreakpointName>(() =>
    typeof window === 'undefined' ? 'lg' : resolveBreakpoint(window.innerWidth)
  );

  useEffect(() => {
    const onResize = () => {
      const next = resolveBreakpoint(window.innerWidth);
      setBp((prev) => (prev === next ? prev : next));
    };
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return bp;
}

/**
 * Returns true when viewport width is below the md (768px) desktop threshold.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window === 'undefined' ? false : window.innerWidth < 768
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

/**
 * Returns live visual viewport height in pixels (tracks mobile URL bar collapse & soft keyboard).
 */
export function useViewportHeight(): number {
  const getHeight = () => {
    if (typeof window === 'undefined') return 800;
    return Math.round(window.visualViewport?.height ?? window.innerHeight);
  };

  const [height, setHeight] = useState<number>(getHeight);

  useEffect(() => {
    const update = () => setHeight(getHeight());
    update();
    window.addEventListener('resize', update, { passive: true });
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return height;
}

/**
 * Tracks OS/browser prefers-reduced-motion setting AND the user's "Reduce animations" toggle reactively.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const osReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const userReduced = getReduceAnimationsPreference();
    document.documentElement.classList.toggle('reduce-motion', userReduced);
    return osReduced || userReduced;
  });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const userReduced = getReduceAnimationsPreference();
      document.documentElement.classList.toggle('reduce-motion', userReduced);
      setReduced(mq.matches || userReduced);
    };
    update();
    mq.addEventListener('change', update);
    window.addEventListener(MOTION_CHANGE_EVENT, update);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener(MOTION_CHANGE_EVENT, update);
    };
  }, []);

  return reduced;
}
