import { MONTH_THEMES } from '@/components/ui';
import { SEED_WEEKS } from '@/data/roadmap';

export function HorizontalRoadmapSection() {
  return (
    <section
      data-horizontal-pin
      className="relative z-30 overflow-hidden py-10 md:py-14"
    >
      <div className="mx-auto mb-5 max-w-6xl px-4 sm:px-6 md:mb-6">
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

      {/* Mobile: native horizontal scroll-snap row (zero scroll-jack); Desktop md+: GSAP pinned scrub */}
      <div className="snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth px-4 pb-3 md:snap-none md:overflow-visible md:px-0">
        <div
          data-horizontal-track
          className="relative flex w-max items-stretch gap-3 px-1 md:px-10"
        >
          {/* Horizontal connector line (static full gradient on mobile, scrubbed on md+) */}
          <div
            className="pointer-events-none absolute left-4 right-4 top-6 h-1 rounded-full bg-gray-200 md:left-10 md:right-10"
            aria-hidden="true"
          >
            <div
              data-horizontal-line
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-brand-red via-brand-gold to-[#22B8CF]"
            />
          </div>

          {SEED_WEEKS.map((w) => {
            const mt = MONTH_THEMES[w.month];
            return (
              <div
                key={w.id}
                className={`relative z-10 w-[236px] shrink-0 snap-center rounded-poster-sm border p-3.5 shadow-poster xs:w-[248px] md:w-[210px] md:snap-none ${mt.tintClass} ${mt.borderClass}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-lg px-2 py-0.5 font-display text-xs font-extrabold text-white"
                    style={{ backgroundColor: mt.accentHex }}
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
      </div>
    </section>
  );
}
