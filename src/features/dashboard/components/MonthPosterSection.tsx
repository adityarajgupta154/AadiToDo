import { Fragment, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Layers, Target } from 'lucide-react';
import { RibbonBanner } from '@/components/layout';
import {
  Card,
  CountUp,
  MONTH_THEMES,
  MonthStickerIllustration,
  ProgressBar,
  RevealSection,
  TiltCard,
  type MonthNumber,
} from '@/components/ui';
import { HEADER_TEXTS, SEED_MONTHS } from '@/data/roadmapMeta';
import { PourScroll, PushStack, useMotion } from '@/motion';
import type { ProgressCounts } from '@/utils/progress';

interface MonthPosterSectionProps {
  monthProgress: Record<MonthNumber, ProgressCounts>;
  dsaSolvedCount: number;
  projectsByMonth: Record<MonthNumber, { done: number; total: number }>;
}

const MONTH_WIPE_TINTS: Record<MonthNumber, string> = {
  1: 'rgba(253, 236, 238, 0.72)',
  2: 'rgba(255, 246, 216, 0.75)',
  3: 'rgba(227, 245, 251, 0.75)',
  4: 'rgba(241, 236, 255, 0.75)',
  5: 'rgba(255, 241, 229, 0.75)',
  6: 'rgba(232, 250, 239, 0.75)',
};

export function MonthPosterSection({
  monthProgress,
  dsaSolvedCount,
  projectsByMonth,
}: MonthPosterSectionProps) {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [deckProgress, setDeckProgress] = useState(0);
  const { level, reduced } = useMotion();
  const isFullStack = level === 'full' && !reduced;

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || window.innerWidth >= 640) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-month-carousel-card]'));
    if (cards.length === 0) return;
    const centerX = el.scrollLeft + el.clientWidth / 2;
    let closest = 0;
    let minDist = Number.POSITIVE_INFINITY;
    cards.forEach((card, idx) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - centerX);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    setActiveIdx(closest);
  };

  const scrollToMonth = (idx: number) => {
    const el = carouselRef.current;
    if (el) {
      const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-month-carousel-card]'));
      const target = cards[idx];
      if (target) {
        const left = target.offsetLeft - (el.clientWidth - target.offsetWidth) / 2;
        el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      }
    }
    const deckCard = document.querySelector<HTMLElement>(`[data-push-stack-card="${idx}"]`);
    deckCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveIdx(idx);
  };

  const renderMonthCard = (m: (typeof SEED_MONTHS)[number], stackedMode: boolean) => {
    const mt = MONTH_THEMES[m.month];
    const prog = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };

    return (
      <Card
        padding="none"
        radius="md"
        accent={`month${m.month}`}
        tinted={!stackedMode}
        hoverable
        className={`flex h-full w-full flex-col overflow-hidden ${
          stackedMode ? 'bg-white shadow-poster dark:bg-[#151a26]' : ''
        }`}
      >
        {/* Gradient Header */}
        <div
          className={`${mt.gradientClass} flex min-h-[96px] shrink-0 flex-col justify-between px-3.5 py-3 ${mt.headerTextClass}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <MonthStickerIllustration
                month={m.month}
                size={36}
                className="transition-transform duration-200 md:group-hover:-translate-y-1 md:group-hover:scale-105"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-sm font-extrabold leading-tight sm:text-base">
                  <span>{m.title}</span>
                  <span className="text-xs opacity-90" aria-hidden="true">
                    {m.emoji}
                  </span>
                </div>
                <div className="text-[11px] font-semibold opacity-90">
                  ({m.weeksRange})
                </div>
              </div>
            </div>

            {stackedMode && (
              <span className="shrink-0 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-black tabular-nums text-ink shadow-sm">
                {prog.percent}% ({prog.done}/{prog.total})
              </span>
            )}
          </div>

          <div
            className={`mt-2 truncate rounded-full px-2.5 py-0.5 text-center text-[10.5px] font-bold ${mt.pillBgClass}`}
            title={m.theme}
          >
            {m.theme}
          </div>
        </div>

        {/* Body Topics + Pinned Progress & Target */}
        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <ul className="flex-1 space-y-2">
            {m.highlights.map((item) => (
              <li key={item.title} className="flex items-start gap-2">
                <span
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: mt.accentHex }}
                  aria-hidden="true"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                <span className="text-xs leading-snug text-ink sm:text-[12px]">
                  <strong className="font-bold">{item.title}</strong>
                  {item.subtitle && (
                    <span className="block text-[11px] text-ink-muted sm:text-[10.5px]">
                      {item.subtitle}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-auto space-y-2 pt-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-semibold sm:text-[11px]">
                <span className="text-ink-muted">
                  {prog.done}/{prog.total} tasks
                </span>
                <span className="tabular-nums font-bold text-ink">
                  <CountUp value={prog.percent} suffix="%" />
                </span>
              </div>
              <ProgressBar value={prog.percent} variant="month" month={m.month} size="sm" />
            </div>

            <div
              className={`flex min-h-[72px] items-start gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold text-ink sm:text-[11px] ${mt.targetBgClass}`}
            >
              <Target
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: mt.accentHex }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="flex flex-wrap items-center justify-between gap-1">
                  <strong className="text-[9.5px] uppercase tracking-wider opacity-75">
                    Target:
                  </strong>
                  <span className="flex flex-wrap items-center gap-1">
                    {m.dsaTargetCumulative && (
                      <span
                        className="rounded-full bg-white/80 px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums"
                        style={{ color: mt.accentHex }}
                      >
                        DSA {dsaSolvedCount}/{m.dsaTargetCumulative}
                      </span>
                    )}
                    {m.projectTargetCount && (
                      <span
                        className="rounded-full bg-white/80 px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums"
                        style={{ color: mt.accentHex }}
                      >
                        Proj {(projectsByMonth[m.month]?.done ?? 0)}/{m.projectTargetCount}
                      </span>
                    )}
                  </span>
                </span>
                <span className="mt-0.5 block">{m.targetText}</span>
              </span>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  const liteGridOrCarousel = (
    <>
      {/* Mobile: 82vw snap-center carousel with peeking next card; sm-md: 2-col; lg: 3-col; xl+: 6-in-a-row */}
      <div
        ref={carouselRef}
        onScroll={handleCarouselScroll}
        className="no-scrollbar -mx-2.5 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-[9vw] pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:grid-cols-[1fr_14px_1fr_14px_1fr_14px_1fr_14px_1fr_14px_1fr] xl:gap-1.5"
      >
        {SEED_MONTHS.map((m, idx) => {
          const mt = MONTH_THEMES[m.month];
          return (
            <Fragment key={m.month}>
              <Link
                to={`/month/${m.month}`}
                data-month-carousel-card
                className="group flex w-[82vw] max-w-[330px] shrink-0 snap-center sm:w-auto sm:max-w-none"
              >
                <TiltCard className="flex h-full w-full">
                  {renderMonthCard(m, false)}
                </TiltCard>
              </Link>

              {idx < SEED_MONTHS.length - 1 && (
                <div className="hidden items-center justify-center xl:flex" aria-hidden="true">
                  <ArrowRight className="h-4 w-4" style={{ color: mt.accentHex }} strokeWidth={2.75} />
                </div>
              )}
            </Fragment>
          );
        })}
      </div>

      {/* Mobile Carousel Dot Indicators */}
      <div
        className="mt-2 flex items-center justify-center gap-1 sm:hidden"
        role="tablist"
        aria-label="Select roadmap month card"
      >
        {SEED_MONTHS.map((m, idx) => {
          const active = activeIdx === idx;
          return (
            <button
              key={m.month}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Jump to ${m.title}`}
              onClick={() => scrollToMonth(idx)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <span
                className={`h-2 rounded-full transition-all duration-200 ${
                  active ? 'w-6 bg-brand-red' : 'w-2 bg-poster-border'
                }`}
              />
            </button>
          );
        })}
      </div>
    </>
  );

  const currentMonthNum = (Math.min(6, Math.max(1, activeIdx + 1))) as MonthNumber;
  const nextMonthNum = (Math.min(6, currentMonthNum + 1)) as MonthNumber;

  return (
    <RevealSection>
      <PourScroll
        variant="section-wipe"
        progress={deckProgress}
        colour={MONTH_WIPE_TINTS[currentMonthNum]}
        nextColour={MONTH_WIPE_TINTS[nextMonthNum]}
        className="mt-8 rounded-poster-lg border border-poster-border shadow-poster dark:border-white/10 dark:bg-[#151a26]/85 sm:mt-10"
      >
        <section
          aria-label="6 Months Roadmap"
          className="relative px-2.5 pb-5 pt-7 sm:px-5 sm:pt-8"
        >
          <div className="mb-4" style={{ marginTop: '-2.6rem' }}>
            <RibbonBanner title={HEADER_TEXTS.ribbonTitle} />
          </div>

          {isFullStack && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-poster-border bg-white/90 px-3 py-1 text-[11px] font-extrabold text-ink shadow-sm dark:border-white/15 dark:bg-[#151a26]">
                <Layers className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                <span>Stacked Month Deck · Scroll to push cards</span>
              </span>
              <div className="no-scrollbar flex max-w-full flex-nowrap gap-1 overflow-x-auto pb-0.5">
                {SEED_MONTHS.map((m, idx) => (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => scrollToMonth(idx)}
                    className={`min-h-[34px] shrink-0 rounded-full border px-2.5 text-[11px] font-extrabold transition-colors ${
                      activeIdx === idx
                        ? 'border-[#1F2430] bg-ribbon-red text-white dark:border-amber-400/75'
                        : 'border-poster-border bg-white/85 text-ink-muted hover:text-ink dark:border-white/10 dark:bg-[#19202e]'
                    }`}
                  >
                    M{m.month}
                  </button>
                ))}
              </div>
            </div>
          )}

          <PushStack
            mode="scroll-deck"
            stickyTop={76}
            onActiveIndexChange={(idx, prog) => {
              setActiveIdx(idx);
              setDeckProgress(prog);
            }}
            liteFallback={liteGridOrCarousel}
            className={isFullStack ? 'mx-auto max-w-3xl' : undefined}
          >
            {SEED_MONTHS.map((m) => (
              <Link
                key={m.month}
                to={`/month/${m.month}`}
                data-month-deck-card={m.month}
                className="group block w-full"
              >
                <TiltCard className="w-full rounded-poster-sm">
                  {renderMonthCard(m, true)}
                </TiltCard>
              </Link>
            ))}
          </PushStack>
        </section>
      </PourScroll>
    </RevealSection>
  );
}
