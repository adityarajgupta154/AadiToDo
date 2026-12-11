import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, LayoutGrid, List, Sparkles, Target } from 'lucide-react';
import { AppShell, Breadcrumbs, RibbonBanner } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  MONTH_ICONS,
  MONTH_THEMES,
  ProgressBar,
  ProgressRing,
  Skeleton,
  type MonthNumber,
} from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useRoadmapMetrics, useWeeks } from '@/hooks/useRoadmapData';
import { PourScroll, type PourMarker } from '@/motion';
import { MonthTower3D } from '@/three';
import { RoadmapModeSwitch } from '@/features/a2z/RoadmapModeSwitch';
import type { WeekStatus } from '@/types';

type ViewMode = 'timeline' | 'grid';

const STATUS_BADGE: Record<WeekStatus, 'success' | 'danger' | 'info' | 'default'> = {
  Done: 'success',
  Late: 'danger',
  'In Progress': 'info',
  Upcoming: 'default',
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

  const [monthFilter, setMonthFilter] = useState<'All' | MonthNumber>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [showFloatingJump, setShowFloatingJump] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowFloatingJump(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const currentWeekRef = useRef<HTMLAnchorElement | null>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const didAutoScroll = useRef(false);

  // Auto-scroll active month filter pill smoothly into view on mobile
  useEffect(() => {
    const chip = chipRefs.current[String(monthFilter)];
    if (!chip) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    chip.scrollIntoView({
      behavior: reduced ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [monthFilter]);

  useEffect(() => {
    if (loading || weeks.length === 0 || didAutoScroll.current) return;
    didAutoScroll.current = true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      currentWeekRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 120);
  }, [loading, weeks.length]);

  const scrollToCurrent = () => {
    setMonthFilter('All');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      currentWeekRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 50);
  };

  const visibleMonths =
    monthFilter === 'All'
      ? SEED_MONTHS
      : SEED_MONTHS.filter((m) => m.month === monthFilter);

  const tubeMarkers: PourMarker[] = Array.from({ length: 24 }, (_, idx) => {
    const wNum = idx + 1;
    const wId = `w${wNum}`;
    const mNum = Math.ceil(wNum / 4) as MonthNumber;
    const status = weekStatus[wId] ?? 'Upcoming';
    return {
      id: wId,
      label: `W${wNum}`,
      colour: MONTH_THEMES[mNum].accentHex,
      completed: status === 'Done',
      active: wNum === currentWeekIndex,
    };
  });

  return (
    <AppShell>
      <PourScroll variant="roadmap-tube" markers={tubeMarkers} />
      <div className="min-w-0 pl-5 sm:pl-7">
      <Breadcrumbs items={[{ label: 'Roadmap' }]} />
      <RoadmapModeSwitch />
      <div className="mb-6">
        <RibbonBanner title="6 Months · 24-Week Career Roadmap" />
      </div>

      {/* Header with Overall Progress Ring, Current Week Chip & 3D Month Tower */}
      <Card accent="red" radius="md">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
          <div className="flex items-center gap-4 lg:col-span-7">
            {loading ? (
              <Skeleton variant="circle" className="h-24 w-24" />
            ) : (
              <ProgressRing
                value={overall.percent}
                size={96}
                strokeWidth={8}
                sublabel={`${overall.done}/${overall.total}`}
              />
            )}
            <div>
              <h1 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                24-Week Roadmap Timeline
              </h1>
              <p className="mt-1 text-xs text-ink-muted">
                Track all 6 months week by week. Click any week or 3D month block to inspect
                tasks and DSA targets.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={scrollToCurrent}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-poster-border bg-month-1-tint px-3.5 py-2 text-xs font-extrabold text-brand-red-deep transition-colors hover:bg-brand-red hover:text-white sm:min-h-0 sm:px-3 sm:py-1"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Current week: W{currentWeekIndex}</span>
                </button>
                <Link to={`/week/${currentWeekIndex}`}>
                  <Button size="sm" variant="primary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Open W{currentWeekIndex}
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <MonthTower3D
              monthProgress={monthProgress}
              currentMonth={Math.min(6, Math.max(1, Math.ceil(currentWeekIndex / 4))) as MonthNumber}
              height={180}
            />
          </div>
        </div>
      </Card>

      {/* Sticky Horizontal Scrollable Month Filter & View Mode Toggle */}
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 mt-4 rounded-poster border border-poster-border/80 bg-white/95 px-3 py-2.5 shadow-poster backdrop-blur-md dark:border-white/10 dark:bg-[#151a26]/95 md:top-[4.25rem]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
            role="tablist"
            aria-label="Filter by month"
          >
            <button
              ref={(el) => {
                chipRefs.current.All = el;
              }}
              type="button"
              role="tab"
              aria-selected={monthFilter === 'All'}
              onClick={() => setMonthFilter('All')}
              className={`min-h-[44px] shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1.5 ${
                monthFilter === 'All'
                  ? 'bg-ribbon-red text-white shadow-sm'
                  : 'bg-gray-100 text-ink-muted hover:text-ink'
              }`}
            >
              All
            </button>
            {SEED_MONTHS.map((m) => {
              const active = monthFilter === m.month;
              const mt = MONTH_THEMES[m.month];
              return (
                <button
                  key={m.month}
                  ref={(el) => {
                    chipRefs.current[String(m.month)] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMonthFilter(m.month)}
                  className={`min-h-[44px] shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1.5 ${
                    active
                      ? `${mt.gradientClass} ${mt.headerTextClass} shadow-sm`
                      : 'bg-gray-100 text-ink-muted hover:text-ink'
                  }`}
                >
                  M{m.month}
                </button>
              );
            })}
          </div>

          <div className="inline-flex self-end rounded-xl border border-poster-border/70 bg-poster-pink/50 p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              aria-pressed={viewMode === 'timeline'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1 ${
                viewMode === 'timeline'
                  ? 'bg-white text-brand-red-deep shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Timeline</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1 ${
                viewMode === 'grid'
                  ? 'bg-white text-brand-red-deep shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>

      {/* Month Sections */}
      {loading ? (
        <div className="mt-6 space-y-6">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : weeks.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            illustration="roadmap"
            title="No roadmap weeks loaded yet"
            description="Check Settings to initialize or reset your 24-week schedule."
            actionLabel="Go to Settings"
            actionTo="/settings"
          />
        </div>
      ) : (
        <div className="mt-6 space-y-7">
          {visibleMonths.map((m) => {
            const mt = MONTH_THEMES[m.month];
            const Icon = MONTH_ICONS[m.month];
            const mProg = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };
            const monthWeeks = weeks.filter((w) => w.month === m.month);

            return (
              <Card key={m.month} padding="none" accent={`month${m.month}`} className="overflow-hidden">
                {/* Month Gradient Header */}
                <div className={`${mt.gradientClass} px-4 py-4 sm:px-6 ${mt.headerTextClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/25 backdrop-blur-sm">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-extrabold">
                            {m.title} ({m.weeksRange})
                          </h2>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${mt.pillBgClass}`}>
                            {m.theme}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs opacity-90">
                          <span className="inline-flex items-center gap-1">
                            <Target className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Target: {m.targetText}</span>
                          </span>
                          {m.dsaTargetCumulative && (
                            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold tabular-nums">
                              DSA {dsaSolvedCount}/{m.dsaTargetCumulative}
                            </span>
                          )}
                          {m.projectTargetCount && (
                            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold tabular-nums">
                              Projects {projectsByMonth[m.month]?.done ?? 0}/{m.projectTargetCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="min-w-[130px]">
                        <div className="mb-1 flex items-center justify-between text-xs font-bold tabular-nums">
                          <span>
                            {mProg.done}/{mProg.total} tasks
                          </span>
                          <span>{mProg.percent}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-black/15">
                          <div
                            className="h-full rounded-full bg-white transition-all duration-300"
                            style={{ width: `${mProg.percent}%` }}
                          />
                        </div>
                      </div>
                      <Link
                        to={`/month/${m.month}`}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-transform hover:scale-105 ${mt.pillBgClass}`}
                      >
                        Month View →
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Weeks Container (Single-Column Left-Rail Timeline or 1->2->3->4 Grid) */}
                <div className="p-3.5 sm:p-6">
                  {viewMode === 'timeline' ? (
                    <div className="relative space-y-3 pl-5 sm:space-y-3.5 sm:pl-8">
                      <div
                        className="absolute bottom-4 left-2 top-4 w-0.5 rounded-full sm:left-3.5"
                        style={{ backgroundColor: `${mt.accentHex}38` }}
                        aria-hidden="true"
                      />

                      {monthWeeks.map((w) => {
                        const isCurrent = w.index === currentWeekIndex;
                        const prog = weekProgress[w.id] ?? { done: 0, total: 0, percent: 0 };
                        const status = weekStatus[w.id] ?? 'Upcoming';

                        return (
                          <Link
                            key={w.id}
                            ref={isCurrent ? currentWeekRef : undefined}
                            to={`/week/${w.index}`}
                            className={`perf-virtual-card group relative block w-full rounded-poster-sm border p-3.5 transition-all hover:-translate-y-0.5 sm:p-4 ${
                              isCurrent
                                ? 'border-brand-red bg-month-1-tint/60 ring-2 ring-brand-red/35 shadow-[0_0_24px_rgba(215,38,61,0.18)]'
                                : `${mt.tintClass} ${mt.borderClass} hover:shadow-md`
                            }`}
                          >
                            {/* Timeline node dot */}
                            <span
                              className={`absolute -left-[20px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-sm sm:-left-[26px] sm:top-5 ${
                                isCurrent ? 'ring-4 ring-brand-red/25' : ''
                              }`}
                              style={{
                                backgroundColor: isCurrent ? '#D7263D' : mt.accentHex,
                              }}
                              aria-hidden="true"
                            />

                            <div className="space-y-2">
                              <h3 className="line-clamp-2 font-display text-sm font-extrabold leading-snug text-ink group-hover:text-brand-red-deep sm:text-base">
                                <span
                                  className="mr-1.5 inline-block rounded-md px-1.5 py-0.5 align-middle font-display text-[11px] font-extrabold text-white"
                                  style={{ backgroundColor: mt.accentHex }}
                                >
                                  W{w.index}
                                </span>
                                {w.title}
                              </h3>

                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {isCurrent && <Badge variant="red">Current</Badge>}
                                  <Badge variant={STATUS_BADGE[status]}>{status}</Badge>
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium tabular-nums text-ink-muted">
                                    <Calendar className="h-3 w-3" aria-hidden="true" />
                                    {w.startDate}
                                  </span>
                                </div>

                                <div className="w-full sm:w-44">
                                  <ProgressBar
                                    value={prog.percent}
                                    variant="month"
                                    month={m.month}
                                    size="sm"
                                    showLabel
                                    label={`${prog.done}/${prog.total}`}
                                  />
                                </div>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {monthWeeks.map((w) => {
                        const isCurrent = w.index === currentWeekIndex;
                        const prog = weekProgress[w.id] ?? { done: 0, total: 0, percent: 0 };
                        const status = weekStatus[w.id] ?? 'Upcoming';

                        return (
                          <Link
                            key={w.id}
                            ref={isCurrent ? currentWeekRef : undefined}
                            to={`/week/${w.index}`}
                            className={`perf-virtual-card group flex w-full min-w-0 max-w-full flex-col justify-between gap-3 overflow-hidden rounded-poster-sm border p-3.5 transition-all hover:-translate-y-0.5 ${
                              isCurrent
                                ? 'border-brand-red bg-month-1-tint/60 ring-2 ring-brand-red/35 shadow-[0_0_24px_rgba(215,38,61,0.18)]'
                                : `${mt.tintClass} ${mt.borderClass} hover:shadow-md`
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span
                                  className="rounded-lg px-2 py-0.5 font-display text-xs font-extrabold text-white"
                                  style={{ backgroundColor: mt.accentHex }}
                                >
                                  W{w.index}
                                </span>
                                <div className="flex items-center gap-1">
                                  {isCurrent && <Badge variant="red">Current</Badge>}
                                  <Badge variant={STATUS_BADGE[status]}>{status}</Badge>
                                </div>
                              </div>
                              <h3 className="mt-2 font-display text-sm font-extrabold leading-snug text-ink group-hover:text-brand-red-deep">
                                {w.title}
                              </h3>
                              <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{w.theme}</p>
                            </div>

                            <div className="space-y-2 pt-1">
                              <div className="text-[11px] font-medium tabular-nums text-ink-muted">
                                {w.startDate} → {w.endDate}
                              </div>
                              <ProgressBar
                                value={prog.percent}
                                variant="month"
                                month={m.month}
                                size="sm"
                                showLabel
                                label={`${prog.done}/${prog.total}`}
                              />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Floating "Jump to current week" pill when scrolled past hero */}
      {!loading && weeks.length > 0 && showFloatingJump && (
        <button
          type="button"
          onClick={scrollToCurrent}
          aria-label={`Jump to current week W${currentWeekIndex}`}
          className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] left-4 z-30 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-ribbon-red px-4 py-2 text-xs font-extrabold text-white shadow-poster transition-transform hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red md:bottom-6 md:left-6"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Jump to W{currentWeekIndex}</span>
        </button>
      )}
      </div>
    </AppShell>
  );
}
