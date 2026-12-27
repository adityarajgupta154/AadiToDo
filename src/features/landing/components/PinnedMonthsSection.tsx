// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XRXW4MKWVK
import { useEffect, useRef, useState } from 'react';
import { Check, Target } from 'lucide-react';
import { MONTH_ICONS, MONTH_THEMES } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useIsMobile } from '@/hooks/useResponsive';
import { useMotion } from '@/motion';

interface StickyCardVisualState {
  scale: number;
  dimOpacity: number;
  covered: boolean;
}

export function PinnedMonthsSection() {
  const { level, reduced } = useMotion();
  const isMobile = useIsMobile();
  const useStickyPush = !isMobile && !reduced && level === 'full';

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [cardStates, setCardStates] = useState<StickyCardVisualState[]>([]);

  useEffect(() => {
    if (!useStickyPush) return;

    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const nodes = cardRefs.current;
      const nextStates: StickyCardVisualState[] = [];
      for (let i = 0; i < SEED_MONTHS.length; i++) {
        const cur = nodes[i];
        const next = nodes[i + 1];
        if (!cur || !next) {
          nextStates.push({ scale: 1, dimOpacity: 0, covered: false });
          continue;
        }
        const curRect = cur.getBoundingClientRect();
        const nextRect = next.getBoundingClientRect();
        const stickyTop = 78 + i * 14;
        const isPinned = curRect.top <= stickyTop + 4;
        const unscaledBottom = curRect.top + cur.offsetHeight;
        const covered = nextRect.top <= Math.max(curRect.bottom, unscaledBottom) + 6;
        const approachRange = 80;
        const gap = nextRect.top - unscaledBottom;
        const approach = isPinned ? Math.max(0, Math.min(1, 1 - gap / approachRange)) : 0;
        nextStates.push({
          scale: Number((1 - approach * 0.045).toFixed(4)),
          dimOpacity: Number((approach * 0.25).toFixed(3)),
          covered,
        });
      }
      setCardStates(nextStates);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [useStickyPush]);

  const effectiveCardStates = useStickyPush ? cardStates : [];

  return (
    <section
      id="roadmap"
      data-landing-section="roadmap"
      className="relative isolate overflow-x-clip bg-white py-16 md:py-24 dark:bg-[#0F162D]"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="inline-block rounded-full border border-poster-border bg-month-1-tint px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
            6 Months · Step by Step
          </span>
          <h2 className="fluid-h2 mt-3 font-display font-black italic text-ink">
            Six Focused Months From Basics to Agentic AI
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-ink-muted">
            Every month bundles clear topics, LeetCode targets, and a flagship project milestone.
          </p>
        </div>

        <div
          data-month-cards
          className={
            useStickyPush
              ? 'mx-auto max-w-4xl space-y-20 pb-12'
              : 'grid grid-cols-1 gap-5 md:grid-cols-2'
          }
        >
          {SEED_MONTHS.map((m, idx) => {
            const mt = MONTH_THEMES[m.month];
            const Icon = MONTH_ICONS[m.month];
            const st = effectiveCardStates[idx] ?? { scale: 1, dimOpacity: 0, covered: false };

            return (
              <div
                key={m.month}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-month-card={String(m.month)}
                data-month-num={m.month}
                style={
                  useStickyPush
                    ? {
                        position: 'sticky',
                        top: `${78 + idx * 14}px`,
                        zIndex: 10 + idx,
                        transform: `scale(${st.scale})`,
                        transformOrigin: 'top center',
                        opacity: st.covered ? 0 : 1,
                        visibility: st.covered ? 'hidden' : 'visible',
                        pointerEvents: st.covered ? 'none' : 'auto',
                        transition: 'transform 90ms ease-out',
                      }
                    : undefined
                }
                className="relative overflow-hidden rounded-[24px] border-2 border-[#1F2430] bg-white shadow-[0_12px_30px_rgba(31,36,48,0.1)] dark:border-amber-400/50 dark:bg-[#141B30]"
              >
                {/* Local dim overlay scoped strictly inside this card when next card overlaps */}
                {useStickyPush && st.dimOpacity > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-[22px] bg-[#0B1020]"
                    style={{ opacity: st.dimOpacity }}
                  />
                )}

                <div
                  className={`${mt.gradientClass} flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5 ${mt.headerTextClass}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/25">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-extrabold sm:text-base">
                        {m.title} {m.emoji} · ({m.weeksRange})
                      </div>
                      <div className="truncate text-xs font-semibold opacity-95">{m.theme}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${mt.pillBgClass}`}
                  >
                    4 Weeks
                  </span>
                </div>

                <div className="grid gap-4 bg-white p-5 dark:bg-[#141B30] sm:grid-cols-12 sm:items-center">
                  <ul className="min-w-0 space-y-2 sm:col-span-7">
                    {m.highlights.map((h) => (
                      <li key={h.title} className="flex items-start gap-2.5 text-sm text-ink sm:text-xs">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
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
                    className={`flex min-w-0 items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold text-ink sm:col-span-5 ${mt.targetBgClass}`}
                  >
                    <Target
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: mt.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                      <strong className="block text-[10px] uppercase tracking-wider opacity-80">
                        Target:
                      </strong>
                      {m.targetText}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
