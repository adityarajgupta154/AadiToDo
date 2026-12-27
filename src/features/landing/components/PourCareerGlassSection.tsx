// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZAJP7XQJZN
import { useMemo, useRef, useState } from 'react';
import { MONTH_THEMES } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useIsMobile } from '@/hooks/useResponsive';
import { PourScroll, useMotion, useScrollProgress, type PourMarker } from '@/motion';

/**
 * Landing "Fill your career glass" interactive section:
 * CSS-sticky 240svh stage on Desktop Full (zero GSAP pin collisions) and compact vertical block on Mobile/Lite/Off.
 */
export function PourCareerGlassSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { level, reduced } = useMotion();
  const isMobile = useIsMobile();
  const useStickyPour = !isMobile && !reduced && level === 'full';

  const scrollProg = useScrollProgress(sectionRef);
  const [manualProg, setManualProg] = useState<number | null>(null);

  const effectiveProgress = useStickyPour
    ? manualProg ?? Math.max(0.08, Math.min(1, scrollProg))
    : manualProg ?? 0.85;

  const markers: PourMarker[] = useMemo(
    () =>
      SEED_MONTHS.map((m) => ({
        id: m.month,
        label: `${m.title} · ${m.emoji}`,
        sublabel: `${m.weeksRange} — ${m.theme}`,
        colour: MONTH_THEMES[m.month].accentHex,
      })),
    []
  );

  if (!useStickyPour) {
    return (
      <section
        id="pour"
        data-landing-section="pour"
        aria-label="Fill your career glass"
        className="relative isolate overflow-clip bg-[#FDF5F7] py-16 md:py-24 dark:bg-[#10172b]"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <PourScroll
            variant="career-glass"
            progress={effectiveProgress}
            markers={markers}
            onProgressChange={(p) => setManualProg(p)}
            title="Fill Your Career Glass"
            subtitle="Tap any month level to pour momentum across all 6 months — each milestone lights up your AI engineering growth."
          />
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="pour"
      data-landing-section="pour"
      aria-label="Fill your career glass"
      className="relative isolate overflow-x-clip bg-[#FDF5F7] dark:bg-[#10172b]"
      style={{ minHeight: '240svh' }}
    >
      <div className="sticky top-[74px] mx-auto flex min-h-[calc(100svh-84px)] max-w-[1200px] items-center px-6 py-10 lg:px-8">
        <PourScroll
          variant="career-glass"
          progress={effectiveProgress}
          markers={markers}
          onProgressChange={(p) => setManualProg(p)}
          title="Fill Your Career Glass"
          subtitle="Scroll to pour momentum across all 6 months — each level lights up your next AI engineering milestone."
          className="w-full bg-white dark:bg-[#141B30]"
        />
      </div>
    </section>
  );
}
