// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZYRVLD2WN2
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, LayoutGrid, List, Target } from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  CheckStamp,
  HandDrawnUnderline,
  InkProgressBar,
  InkRing,
  MarkerButton,
  PaperBookmark,
  PaperCard,
  StickerBadge,
} from '@/components/notebook';
import { EmptyState, MONTH_ICONS, Skeleton, type MonthNumber } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useRoadmapMetrics, useWeeks } from '@/hooks/useRoadmapData';
import { RoadmapModeSwitch } from '@/features/a2z/RoadmapModeSwitch';
import type { WeekStatus } from '@/types';

type ViewMode = 'timeline' | 'grid';

const MONTH_TAB_TINT: Record<MonthNumber, string> = {
  1: 'bg-[var(--tint-yellow)] border-nb-yellow',
  2: 'bg-[var(--tint-rose)] border-nb-rose',
  3: 'bg-[var(--tint-sage)] border-nb-sage',
  4: 'bg-[var(--tint-sky)] border-nb-sky',
  5: 'bg-[var(--tint-lavender)] border-nb-lavender',
  6: 'bg-[var(--tint-paper-2,var(--paper-2))] border-nb-border',
};

const MONTH_BAR_COLOR: Record<MonthNumber, string> = {
  1: 'var(--highlighter)',
  2: 'var(--rose)',
  3: 'var(--sage)',
  4: 'var(--sky)',
  5: 'var(--lavender)',
  6: 'var(--marker-red)',
};

const MONTH_SUBLABEL: Record<MonthNumber, string> = {
  1: 'Programming',
  2: 'DSA + React',
  3: 'AI + ML',
  4: 'Applied ML',
  5: 'GenAI',
  6: 'AI Agents',
};

const STATUS_TONE: Record<WeekStatus, 'sage' | 'rose' | 'sky' | 'neutral'> = {
  Done: 'sage',
  Late: 'rose',
  'In Progress': 'sky',
  Upcoming: 'neutral',
};

const STATUS_LABEL: Record<WeekStatus, string> = {
  Done: 'Done',
  Late: 'Late',
  'In Progress': 'Current',
  Upcoming: 'Upcoming',
};

export function RoadmapPage() {
  const { weeks, loading } = useWeeks();
  const {
    currentWeekIndex,
    overall,
    weekProgress,
    weekStatus,
    monthProgress,
    dsaSolvedCount,
    projectsByMonth,
  } = useRoadmapMetrics();

  const currentMonth = Math.min(6, Math.max(1, Math.ceil(currentWeekIndex / 4))) as MonthNumber;
  const [selectedMonth, setSelectedMonth] = useState<'All' | MonthNumber>(currentMonth);
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const currentWeekRef = useRef<HTMLAnchorElement | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const chip = chipRefs.current[String(selectedMonth)];
    if (!chip) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    chip.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [selectedMonth]);

  const scrollToCurrent = () => {
    setSelectedMonth(currentMonth);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      currentWeekRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const visibleMonths =
    selectedMonth === 'All'
      ? SEED_MONTHS
      : SEED_MONTHS.filter((m) => m.month === selectedMonth);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Roadmap' }]} />
      <RoadmapModeSwitch />

      {/* Title Header — "The Road to AI Engineer" + Overall InkRing */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              The Road to AI Engineer
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 font-mono text-xs text-nb-ink-2">
            6 Months · 24 Weeks · {overall.total} Tasks
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {loading ? (
            <Skeleton variant="circle" className="h-[72px] w-[72px]" />
          ) : (
            <InkRing
              value={overall.percent}
              size={72}
              label={`${overall.percent}%`}
            />
          )}
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-nb-ink-2">
              Overall
            </p>
            <Link to={`/week/${currentWeekIndex}`}>
              <MarkerButton variant="primary" size="sm">
                <span>Open W{currentWeekIndex}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </MarkerButton>
            </Link>
          </div>
        </div>
      </div>

      {/* Six Month Divider Tabs (M1..M6) + View Toggle */}
      <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
        <div
          className="no-scrollbar flex flex-nowrap items-end gap-2 overflow-x-auto pb-1 lg:pb-0"
          role="tablist"
          aria-label="Select roadmap month"
        >
          {SEED_MONTHS.map((m) => {
            const active = selectedMonth === m.month;
            return (
              <button
                key={m.month}
                ref={(el) => {
                  chipRefs.current[String(m.month)] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedMonth(m.month)}
                className={`min-h-[52px] shrink-0 rounded-t-[11px] rounded-b-[4px] border px-3.5 py-2 text-left transition-all ${
                  active
                    ? `${MONTH_TAB_TINT[m.month]} border-b-2 border-b-nb-ink/70 font-bold text-nb-ink notebook-shadow`
                    : 'border-nb-border bg-nb-paper-2/60 text-nb-ink-2 hover:bg-nb-paper hover:text-nb-ink'
                }`}
              >
                <div className="font-heading text-sm font-bold leading-tight">M{m.month}</div>
                <div className="mt-0.5 whitespace-nowrap font-mono text-[10px] font-medium opacity-85">
                  {MONTH_SUBLABEL[m.month]}
                </div>
              </button>
            );
          })}
          <button
            ref={(el) => {
              chipRefs.current.All = el;
            }}
            type="button"
            role="tab"
            aria-selected={selectedMonth === 'All'}
            onClick={() => setSelectedMonth('All')}
            className={`min-h-[52px] shrink-0 rounded-t-[11px] rounded-b-[4px] border px-3.5 py-2 text-center font-mono text-xs font-semibold transition-colors ${
              selectedMonth === 'All'
                ? 'border-nb-ink/80 bg-nb-paper text-nb-ink notebook-shadow'
                : 'border-nb-border bg-nb-paper-2/60 text-nb-ink-2 hover:bg-nb-paper'
            }`}
          >
            All 6
          </button>
        </div>

        <div className="flex items-center gap-2 self-end lg:self-auto">
          <button
            type="button"
            onClick={scrollToCurrent}
            className="min-h-[36px] rounded-full border border-nb-border bg-nb-paper px-3 font-mono text-[11px] font-semibold text-nb-ink hover:bg-nb-paper-2"
          >
            Jump W{currentWeekIndex}
          </button>
          <div className="inline-flex rounded-[10px] border border-nb-border bg-nb-paper-2/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              aria-pressed={viewMode === 'timeline'}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-xs font-semibold ${
                viewMode === 'timeline'
                  ? 'bg-nb-paper text-nb-ink notebook-shadow'
                  : 'text-nb-ink-2 hover:text-nb-ink'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-[8px] px-2.5 text-xs font-semibold ${
                viewMode === 'grid'
                  ? 'bg-nb-paper text-nb-ink notebook-shadow'
                  : 'text-nb-ink-2 hover:text-nb-ink'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Month Paper Sheet(s) */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : weeks.length === 0 ? (
        <EmptyState
          illustration="roadmap"
          title="No roadmap weeks loaded yet"
          description="Check Settings to initialize or reset your 24-week schedule."
          actionLabel="Go to Settings"
          actionTo="/settings"
        />
      ) : (
        <div className="space-y-5">
          {visibleMonths.map((m) => {
            const Icon = MONTH_ICONS[m.month];
            const mProg = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };
            const monthWeeks = weeks.filter((w) => w.month === m.month);

            return (
              <PaperCard key={m.month} tint="paper" hero padding="none" className="overflow-hidden">
                {/* Month Sheet Header */}
                <div className={`border-b border-nb-line px-4 py-4 sm:px-6 ${MONTH_TAB_TINT[m.month]}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-nb-ink/30 bg-nb-paper text-nb-ink">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-heading text-lg font-bold text-nb-ink">
                          {m.title} ({m.weeksRange})
                        </h2>
                        <p className="text-xs font-medium text-nb-ink-2">{m.theme}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right font-mono text-xs text-nb-ink">
                        <span className="font-semibold">
                          {mProg.done}/{mProg.total} tasks
                        </span>{' '}
                        <span className="text-nb-ink-2">· {mProg.percent}%</span>
                      </div>
                      <Link
                        to={`/month/${m.month}`}
                        className="inline-flex min-h-[36px] items-center rounded-[9px] border border-nb-ink/60 bg-nb-paper px-3 text-xs font-semibold text-nb-ink hover:bg-nb-paper-2"
                      >
                        Month View →
                      </Link>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-nb-ink-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
                      <span>Target: {m.targetText}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      {m.dsaTargetCumulative && (
                        <StickerBadge tone="neutral">
                          DSA {dsaSolvedCount}/{m.dsaTargetCumulative}
                        </StickerBadge>
                      )}
                      {m.projectTargetCount && (
                        <StickerBadge tone="neutral">
                          Proj {projectsByMonth[m.month]?.done ?? 0}/{m.projectTargetCount}
                        </StickerBadge>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <InkProgressBar value={mProg.percent} color={MONTH_BAR_COLOR[m.month]} className="h-2" />
                  </div>
                </div>

                {/* Week Rows */}
                <div className="p-3 sm:p-5">
                  {viewMode === 'timeline' ? (
                    <div className="divide-y divide-nb-line">
                      {monthWeeks.map((w) => {
                        const isCurrent = w.index === currentWeekIndex;
                        const prog = weekProgress[w.id] ?? { done: 0, total: 0, percent: 0 };
                        const status = weekStatus[w.id] ?? 'Upcoming';

                        return (
                          <Link
                            key={w.id}
                            ref={isCurrent ? currentWeekRef : undefined}
                            to={`/week/${w.index}`}
                            className={`relative flex min-h-[58px] flex-wrap items-center justify-between gap-3 px-2 py-3 transition-colors hover:bg-nb-paper-2/65 sm:flex-nowrap sm:px-3 ${
                              isCurrent ? 'bg-[var(--tint-sky)]/35' : ''
                            }`}
                          >
                            {isCurrent && (
                              <span className="absolute right-2 top-0" aria-hidden="true">
                                <PaperBookmark label="Now" />
                              </span>
                            )}
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                              <span className="inline-flex h-7 w-9 shrink-0 items-center justify-center rounded-[7px] border border-nb-border bg-nb-paper-2 font-mono text-xs font-semibold text-nb-ink">
                                W{w.index}
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className="truncate font-heading text-sm font-bold text-nb-ink sm:text-[15px]">
                                  {w.title}
                                </h3>
                                <p className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10.5px] text-nb-ink-2">
                                  <Calendar className="h-3 w-3" aria-hidden="true" />
                                  {w.startDate}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2.5 pl-11 sm:pl-0">
                              <StickerBadge tone={isCurrent && status !== 'Done' ? 'sky' : STATUS_TONE[status]}>
                                {isCurrent && status === 'In Progress' ? 'Current' : STATUS_LABEL[status]}
                              </StickerBadge>

                              <div className="hidden w-28 sm:block">
                                <InkProgressBar value={prog.percent} color={MONTH_BAR_COLOR[m.month]} className="h-1.5" />
                              </div>

                              <span className="w-16 text-right font-mono text-xs tabular-nums text-nb-ink">
                                {prog.done}/{prog.total}
                              </span>

                              <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-nb-ink-2">
                                {status === 'Done' ? (
                                  <CheckStamp checked />
                                ) : (
                                  `${prog.percent}%`
                                )}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {monthWeeks.map((w) => {
                        const isCurrent = w.index === currentWeekIndex;
                        const prog = weekProgress[w.id] ?? { done: 0, total: 0, percent: 0 };
                        const status = weekStatus[w.id] ?? 'Upcoming';

                        return (
                          <Link
                            key={w.id}
                            ref={isCurrent ? currentWeekRef : undefined}
                            to={`/week/${w.index}`}
                            className={`relative flex flex-col justify-between gap-3 rounded-[11px] border p-3.5 transition-colors hover:bg-nb-paper-2/60 ${
                              isCurrent ? 'border-nb-ink/70 bg-[var(--tint-sky)]/30' : 'border-nb-border bg-nb-paper'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-[6px] border border-nb-border bg-nb-paper-2 px-2 py-0.5 font-mono text-xs font-semibold text-nb-ink">
                                  W{w.index}
                                </span>
                                <StickerBadge tone={isCurrent && status !== 'Done' ? 'sky' : STATUS_TONE[status]}>
                                  {STATUS_LABEL[status]}
                                </StickerBadge>
                              </div>
                              <h3 className="mt-2 font-heading text-sm font-bold text-nb-ink">
                                {w.title}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs text-nb-ink-2">{w.theme}</p>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between font-mono text-[11px] text-nb-ink-2">
                                <span>{prog.done}/{prog.total}</span>
                                <span className="font-semibold text-nb-ink">{prog.percent}%</span>
                              </div>
                              <InkProgressBar value={prog.percent} color={MONTH_BAR_COLOR[m.month]} className="h-1.5" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </PaperCard>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
