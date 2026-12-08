import { Check, Target } from 'lucide-react';
import { Card, MONTH_ICONS, MONTH_THEMES } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmap';

const PILLARS = [
  { word: 'Learn', monthTarget: 1, desc: 'Java, Python, DSA, ML & Transformer foundations step by step.' },
  { word: 'Build', monthTarget: 3, desc: 'Ship React, FastAPI ML, RAG Document Assistant & Agent apps.' },
  { word: 'Innovate', monthTarget: 5, desc: 'Turn notebooks into live deployed full-stack AI products.' },
  { word: 'Get Placed', monthTarget: 6, desc: 'Hit 120+ DSA Qs, polish portfolio & crush interviews.' },
];

export function PinnedMonthsSection({ activePillarIdx }: { activePillarIdx: number }) {
  const activePillar = PILLARS[activePillarIdx] ?? PILLARS[0];

  const scrollToMonthCard = (monthNum: number) => {
    const el = document.querySelector<HTMLElement>(`[data-month-num="${monthNum}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <section
      id="roadmap"
      data-push-section="months"
      className="min-h-dvh-fallback relative z-20 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Sticky compact pillar bar on mobile/tablet (< lg), GSAP-pinned column on lg+ */}
        <div
          data-pinned-heading
          className="sticky top-[4.25rem] z-30 -mx-4 border-b border-poster-border/50 bg-[#FDF5F7]/95 px-4 py-2.5 dark:bg-[#120F17]/95 lg:static lg:col-span-5 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded-full border border-poster-border bg-month-1-tint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
              6 Months · Step by Step
            </span>
            <span className="text-[11px] font-bold text-brand-red lg:hidden">
              {activePillar.word}
            </span>
          </div>

          {/* Mobile/tablet compact horizontal pillar tabs */}
          <div className="mt-2 grid grid-cols-4 gap-1.5 lg:hidden">
            {PILLARS.map((p, idx) => {
              const active = idx === activePillarIdx;
              return (
                <button
                  key={p.word}
                  type="button"
                  onClick={() => scrollToMonthCard(p.monthTarget)}
                  className={`min-h-[44px] rounded-xl border px-1.5 py-1.5 text-center font-display text-[11px] font-black transition-colors xs:text-xs sm:min-h-[38px] sm:py-1 ${
                    active
                      ? 'border-brand-red bg-white text-brand-red shadow-sm dark:bg-[#19202e]'
                      : 'border-poster-border/50 bg-white/70 text-ink-muted dark:border-white/10 dark:bg-white/5'
                  }`}
                >
                  {p.word}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 line-clamp-1 text-xs font-medium text-ink-muted lg:hidden">
            {activePillar.desc}
          </p>

          {/* Desktop stacked interactive pillar headings */}
          <div className="mt-4 hidden space-y-2 lg:block">
            {PILLARS.map((p, idx) => {
              const active = idx === activePillarIdx;
              return (
                <div
                  key={p.word}
                  className={`rounded-poster-sm border px-4 py-3 transition-transform duration-200 ${
                    active
                      ? 'scale-[1.02] border-brand-red bg-white shadow-poster dark:bg-[#19202e]'
                      : 'border-transparent bg-white/45 opacity-60 dark:bg-white/5'
                  }`}
                >
                  <div
                    className={`font-display text-2xl font-black italic xl:text-3xl ${
                      active ? 'text-brand-red' : 'text-ink'
                    }`}
                  >
                    {p.word}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Scrolling 6 Month Cards */}
        <div data-month-cards className="min-w-0 space-y-4 lg:col-span-7">
          {SEED_MONTHS.map((m) => {
            const mt = MONTH_THEMES[m.month];
            const Icon = MONTH_ICONS[m.month];
            return (
              <Card
                key={m.month}
                padding="none"
                accent={`month${m.month}`}
                tinted
                data-month-card
                data-month-num={m.month}
                className="overflow-hidden"
              >
                <div className={`${mt.gradientClass} flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5 sm:py-3.5 ${mt.headerTextClass}`}>
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/25 sm:h-10 sm:w-10 md:backdrop-blur-sm">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-extrabold sm:text-base">
                        {m.title} {m.emoji} · ({m.weeksRange})
                      </div>
                      <div className="truncate text-xs font-semibold opacity-90">{m.theme}</div>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${mt.pillBgClass}`}>
                    4 Weeks
                  </span>
                </div>

                <div className="grid gap-3.5 p-4 sm:grid-cols-12 sm:items-center sm:gap-4">
                  <ul className="min-w-0 space-y-1.5 sm:col-span-7">
                    {m.highlights.map((h) => (
                      <li key={h.title} className="flex items-start gap-2 text-sm text-ink sm:text-xs">
                        <span
                          className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: mt.accentHex }}
                          aria-hidden="true"
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                        <span className="min-w-0 break-words font-bold">
                          {h.title}{' '}
                          {h.subtitle && (
                            <span className="font-normal text-ink-muted">{h.subtitle}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div
                    className={`flex min-w-0 items-start gap-2 rounded-xl border px-3 py-2 text-xs font-bold text-ink sm:col-span-5 ${mt.targetBgClass}`}
                  >
                    <Target
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: mt.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                      <strong className="block text-[10px] uppercase tracking-wider opacity-75">
                        Target:
                      </strong>
                      {m.targetText}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
