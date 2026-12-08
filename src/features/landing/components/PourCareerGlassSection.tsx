import { useMemo } from 'react';
import { MONTH_THEMES } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmap';
import { PourScroll, type PourMarker } from '@/motion';

/**
 * Landing "Fill your career glass" interactive section:
 * scroll-scrubbed liquid pour across Month 1 (bottom) -> Month 6 (top).
 */
export function PourCareerGlassSection() {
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

  return (
    <section
      aria-label="Fill your career glass"
      className="relative z-20 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12"
    >
      <PourScroll
        variant="career-glass"
        markers={markers}
        title="Fill Your Career Glass"
        subtitle="Scroll to pour momentum across all 6 months — each level lights up your next AI engineering milestone."
      />
    </section>
  );
}
