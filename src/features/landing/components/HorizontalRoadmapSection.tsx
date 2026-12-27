// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-HI2BN3SE2L
import { useEffect, useRef, useState } from 'react';
import { MONTH_THEMES } from '@/components/ui';
import { AA_LANDING_MONTH_HEX } from './aaMonthColors';
import { SEED_WEEKS } from '@/data/roadmapMeta';
import { useIsMobile } from '@/hooks/useResponsive';
import { useMotion, useScrollProgress } from '@/motion';

export function HorizontalRoadmapSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const { level, reduced } = useMotion();
  const isMobile = useIsMobile();
  const useStickyPan = !isMobile && !reduced && level === 'full';
  const progress = useScrollProgress(sectionRef);
  const [maxPan, setMaxPan] = useState(0);

  useEffect(() => {
    if (!useStickyPan) return;
    const updateBounds = () => {
      const vp = viewportRef.current;
      const track = trackRef.current;
      if (!vp || !track) return;
      setMaxPan(Math.max(0, track.scrollWidth - vp.clientWidth + 32));
    };
    updateBounds();
    window.addEventListener('resize', updateBounds, { passive: true });
    return () => window.removeEventListener('resize', updateBounds);
  }, [useStickyPan]);

  const panX = useStickyPan ? Math.round(progress * maxPan) : 0;

  const trackCards = (
    <div
      ref={trackRef}
      data-horizontal-track
      style={
        useStickyPan && maxPan > 0
          ? { transform: `translate3d(-${panX}px, 0, 0)` }
          : undefined
      }
      className="relative flex w-max items-stretch gap-4 px-4 transition-transform duration-75 ease-out md:px-8"
    >
      <div
        className="pointer-events-none absolute left-4 right-4 top-6 h-1 rounded-full bg-gray-200 dark:bg-white/10 md:left-8 md:right-8"
        aria-hidden="true"
      >
        <div
          className="h-full w-full origin-left rounded-full bg-gradient-to-r from-brand-red via-brand-gold to-[#22B8CF]"
          style={
            useStickyPan
              ? { transform: `scaleX(${Math.max(0.08, progress)})` }
              : undefined
          }
        />
      </div>

      {SEED_WEEKS.map((w) => {
        const mt = MONTH_THEMES[w.month];
        return (
          <div
            key={w.id}
            className={`relative z-10 w-[236px] shrink-0 snap-center rounded-poster-sm border-2 bg-white p-4 shadow-poster dark:bg-[#141B30] xs:w-[248px] md:w-[220px] md:snap-none ${mt.tintClass} ${mt.borderClass}`}
          >
            <div className="flex items-center justify-between">
              <span
                className="rounded-lg px-2 py-0.5 font-display text-xs font-extrabold text-white"
                style={{ backgroundColor: AA_LANDING_MONTH_HEX[w.month] }}
              >
                W{w.index}
              </span>
              <span className="text-[10.5px] font-bold text-ink-muted">
                Month {w.month}
              </span>
            </div>
            <div className="mt-2 font-display text-sm font-extrabold text-ink md:text-xs">
              {w.title.replace(/^Week \d+:\s*/, '')}
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-ink-muted md:text-[11px]">
              {w.theme}
            </p>
          </div>
        );
      })}
    </div>
  );

  if (!useStickyPan) {
    return (
      <section
        id="panorama"
        data-landing-section="panorama"
        className="relative isolate overflow-clip bg-white py-16 md:py-24 dark:bg-[#0F162D]"
      >
        <div className="mx-auto mb-6 max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-block rounded-full border border-poster-border bg-month-1-tint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
              Full 24-Week Panorama
            </span>
            <span className="text-xs font-bold text-ink-muted md:hidden">
              Swipe W1 → W24
            </span>
          </div>
          <h2 className="fluid-h2 mt-2 font-display font-black italic text-ink">
            Every Single Week Mapped Out — W1 to W24
          </h2>
        </div>

        <div className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth pb-4">
          {trackCards}
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="panorama"
      data-landing-section="panorama"
      className="relative isolate overflow-x-clip bg-white dark:bg-[#0F162D]"
      style={{ minHeight: '220svh' }}
    >
      <div className="sticky top-[74px] flex min-h-[calc(100svh-84px)] flex-col justify-center py-12">
        <div className="mx-auto mb-8 w-full max-w-[1200px] px-6 lg:px-8">
          <span className="inline-block rounded-full border border-poster-border bg-month-1-tint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
            Full 24-Week Panorama
          </span>
          <h2 className="fluid-h2 mt-2 font-display font-black italic text-ink">
            Every Single Week Mapped Out — W1 to W24
          </h2>
        </div>

        <div ref={viewportRef} className="w-full overflow-hidden py-3">
          {trackCards}
        </div>
      </div>
    </section>
  );
}
