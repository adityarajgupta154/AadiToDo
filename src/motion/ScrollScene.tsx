// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RPG3EQYR5X
import { useEffect, useRef, type ReactNode } from 'react';
import { bindScrollTriggerMediaRefresh, loadGsapMotion, type LoadedGsap } from './gsapLoader';
import { useMotion } from './useMotion';
import type { FunLevel } from './tokens';

export interface ScrollSceneProps {
  children: ReactNode;
  className?: string;
  pin?: boolean;
  scrub?: boolean | number;
  start?: string;
  end?: string;
  onProgress?: (progress: number) => void;
  buildTimeline?: (ctx: {
    tl: gsap.core.Timeline;
    gsap: LoadedGsap['gsap'];
    ScrollTrigger: LoadedGsap['ScrollTrigger'];
    element: HTMLElement;
    level: FunLevel;
  }) => void;
}

/**
 * Lazy-loaded GSAP + ScrollTrigger scene wrapper with automatic Fun Level adaptation
 * and complete gsap.context() + listener cleanup on unmount.
 * Note: pinning is automatically disabled in `lite` and `off` modes.
 */
export function ScrollScene({
  children,
  className = '',
  pin = false,
  scrub = true,
  start = 'top 80%',
  end = '+=520',
  onProgress,
  buildTimeline,
}: ScrollSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { level } = useMotion();
  const onProgressRef = useRef(onProgress);
  const buildTimelineRef = useRef(buildTimeline);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    buildTimelineRef.current = buildTimeline;
  }, [buildTimeline]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || level === 'off') {
      if (level === 'off') onProgressRef.current?.(1);
      return;
    }

    let cancelled = false;
    let revertCtx: (() => void) | undefined;
    let unbindMedia: (() => void) | undefined;

    void loadGsapMotion({ withLenis: false }).then(({ gsap, ScrollTrigger }) => {
      if (cancelled || !containerRef.current) return;

      const allowPin = level === 'full' && pin;
      const allowScrub = level === 'full' ? scrub : false;

      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start,
            end: allowPin ? end : 'bottom 30%',
            pin: allowPin,
            scrub: allowScrub,
            anticipatePin: allowPin ? 1 : 0,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              onProgressRef.current?.(self.progress);
            },
          },
        });

        buildTimelineRef.current?.({
          tl,
          gsap,
          ScrollTrigger,
          element: el,
          level,
        });
      }, el);

      revertCtx = () => ctx.revert();
      unbindMedia = bindScrollTriggerMediaRefresh(el, () => ScrollTrigger.refresh());
    });

    return () => {
      cancelled = true;
      unbindMedia?.();
      revertCtx?.();
    };
  }, [end, level, pin, scrub, start]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
