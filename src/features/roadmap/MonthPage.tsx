import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  Code2,
  FolderKanban,
  Target,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  MONTH_THEMES,
  ProgressBar,
  ProgressRing,
  Skeleton,
  type MonthNumber,
} from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useRoadmapMetrics, useToggleTask, useWeeks } from '@/hooks/useRoadmapData';
import { WaterfillLogo } from '@/motion';
import type { TaskType, WeekStatus } from '@/types';
import { formatShortDateRange } from '@/utils/progress';

const STATUS_BADGE: Record<WeekStatus, 'success' | 'danger' | 'info' | 'default'> = {
  Done: 'success',
  Late: 'danger',
  'In Progress': 'info',
  Upcoming: 'default',
};

const TYPE_BADGE: Record<TaskType, 'info' | 'warning' | 'gold' | 'success'> = {
  study: 'info',
  practice: 'warning',
  build: 'gold',
  revise: 'success',
};

export function MonthPage() {
  const { n } = useParams<{ n: string }>();
  const rawNum = Number(n);
  const monthNum = (
    Number.isInteger(rawNum) && rawNum >= 1 && rawNum <= 6 ? rawNum : 1
  ) as MonthNumber;

  const { weeks, loading } = useWeeks();
  const {
    currentWeekIndex,
    monthProgress,
    tasksByWeek,
    weekProgress,
    weekStatus,
    dsaSolvedCount,
    projectsByMonth,
  } = useRoadmapMetrics();
  const toggleTask = useToggleTask();

  const seedMonth = SEED_MONTHS.find((m) => m.month === monthNum) ?? SEED_MONTHS[0];
  const mt = MONTH_THEMES[monthNum];
  const mProg = monthProgress[monthNum] ?? { done: 0, total: 24, percent: 0 };
  const monthWeeks = weeks.filter((w) => w.month === monthNum);

  const currentInMonth = monthWeeks.find((w) => w.index === currentWeekIndex);
  const defaultExpandedWeekId = currentInMonth?.id ?? monthWeeks[0]?.id ?? '';
  const [expandedOverrides, setExpandedOverrides] = useState<Record<string, boolean>>({});
  const reduced = useReducedMotion();

  const toggleWeek = (weekId: string) => {
    const key = `${monthNum}:${weekId}`;
    setExpandedOverrides((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? weekId === defaultExpandedWeekId),
    }));
  };

  const projCount = projectsByMonth[monthNum] ?? { done: 0, total: 0 };

  return (
    <AppShell>
      {/* Breadcrumb & Horizontal Quick Month Switcher */}
      <Breadcrumbs
        items={[{ label: 'Roadmap', to: '/roadmap' }, { label: seedMonth.title }]}
        rightSlot={
          <div className="no-scrollbar flex max-w-full flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {SEED_MONTHS.map((m) => (
              <Link
                key={m.month}
                to={`/month/${m.month}`}
                className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 py-1 text-xs font-bold transition-colors ${
                  m.month === monthNum
                    ? `${MONTH_THEMES[m.month].gradientClass} ${MONTH_THEMES[m.month].headerTextClass}`
                    : 'border border-black/5 bg-white text-ink-muted hover:text-ink'
                }`}
              >
                M{m.month}
              </Link>
            ))}
          </div>
        }
      />

      {/* Compact Month Hero Card */}
      <Card padding="none" accent={`month${monthNum}`} className="overflow-hidden">
        <div className={`${mt.gradientClass} px-4 py-4 sm:px-7 sm:py-6 ${mt.headerTextClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/90 p-1.5 shadow-sm">
                <WaterfillLogo
                  shape="month"
                  month={monthNum}
                  monthGlyph={seedMonth.emoji}
                  progress={mProg.percent / 100}
                  size={54}
                  enableTilt={false}
                  label={`${seedMonth.title} progress ${mProg.percent}%`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-black tracking-tight sm:text-3xl">
                    {seedMonth.title} {seedMonth.emoji}
                  </h1>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold sm:px-3 sm:text-xs ${mt.pillBgClass}`}>
                    {seedMonth.weeksRange}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold opacity-95 sm:text-sm">{seedMonth.theme}</p>
                <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-xl bg-black/15 px-2.5 py-1 text-[11px] font-semibold sm:px-3 sm:text-xs">
                  <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="line-clamp-2">Target: {seedMonth.targetText}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-poster-sm bg-white/95 px-3.5 py-2.5 text-ink shadow-sm sm:px-4 sm:py-3">
              <ProgressRing
                value={mProg.percent}
                size={64}
                strokeWidth={6}
                month={monthNum}
                sublabel={`${mProg.done}/${mProg.total}`}
              />
              <div className="min-w-0 flex-1 space-y-1.5 text-xs sm:min-w-[115px]">
                <div className="font-extrabold text-ink">Month Progress</div>
                <ProgressBar value={mProg.percent} variant="month" month={monthNum} size="md" />
                <div className="text-[11px] font-medium text-ink-muted">
                  {mProg.done} of {mProg.total} tasks done
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Target Tracker Strip (horizontal snap scroll on narrow phones -> 2-column grid from xs/sm up) */}
        <div className={`no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto p-3.5 xs:grid xs:grid-cols-2 xs:overflow-visible sm:gap-3 sm:p-4 ${mt.tintClass}`}>
          <div className="flex w-[76vw] shrink-0 snap-start flex-col justify-between gap-2 rounded-xl border border-black/5 bg-white/90 px-3.5 py-3 xs:w-auto sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Code2 className="h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink">DSA Target</div>
                <div className="text-[11px] text-ink-muted">
                  {seedMonth.dsaTargetCumulative
                    ? `Target: ${seedMonth.dsaTargetCumulative} Qs`
                    : 'Timetable DSA sets'}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Badge month={monthNum} className="shrink-0 whitespace-nowrap">
                {seedMonth.dsaTargetCumulative
                  ? `${dsaSolvedCount}/${seedMonth.dsaTargetCumulative}`
                  : `${dsaSolvedCount} Solved`}
              </Badge>
              <Link
                to="/dsa"
                className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-xs font-bold text-brand-red-deep hover:underline sm:min-h-[36px]"
              >
                DSA →
              </Link>
            </div>
          </div>

          <div className="flex w-[76vw] shrink-0 snap-start flex-col justify-between gap-2 rounded-xl border border-black/5 bg-white/90 px-3.5 py-3 xs:w-auto sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <FolderKanban className="h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-ink">Projects</div>
                <div className="text-[11px] text-ink-muted">
                  {seedMonth.projectTargetCount
                    ? `Target: ${seedMonth.projectTargetCount} build(s)`
                    : 'Foundation builds'}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Badge month={monthNum} className="shrink-0 whitespace-nowrap">
                {seedMonth.projectTargetCount
                  ? `${projCount.done}/${seedMonth.projectTargetCount}`
                  : `${projCount.done} Done`}
              </Badge>
              <Link
                to="/projects"
                className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-xs font-bold text-brand-red-deep hover:underline sm:min-h-[36px]"
              >
                Projects →
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 Expandable Week Accordions */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-ink">
            Weeks in {seedMonth.title} ({monthWeeks.length})
          </h2>
          <Link
            to="/roadmap"
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap text-xs font-bold text-brand-red-deep hover:underline sm:min-h-0"
          >
            View Full 24-Week Timeline →
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton variant="card" />
            <Skeleton variant="card" />
          </div>
        ) : monthWeeks.length === 0 ? (
          <EmptyState
            illustration="roadmap"
            title={`No weeks found for Month ${monthNum}`}
            description="Check Settings to initialize or reset your 24-week roadmap."
            actionLabel="Go to Settings"
            actionTo="/settings"
          />
        ) : (
          monthWeeks.map((week) => {
            const isExpanded =
              expandedOverrides[`${monthNum}:${week.id}`] ?? week.id === defaultExpandedWeekId;
            const isCurrent = week.index === currentWeekIndex;
            const weekTasks = tasksByWeek[week.id] ?? [];
            const prog = weekProgress[week.id] ?? { done: 0, total: 0, percent: 0 };
            const status = weekStatus[week.id] ?? 'Upcoming';

            return (
              <Card
                key={week.id}
                padding="none"
                accent={`month${monthNum}`}
                className={`overflow-hidden ${
                  isCurrent ? 'ring-2 ring-brand-red/40' : ''
                }`}
              >
                <div className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${mt.tintClass}`}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleWeek(week.id)}
                    className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-ink transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-lg px-2 py-0.5 font-display text-xs font-extrabold text-white"
                          style={{ backgroundColor: mt.accentHex }}
                        >
                          W{week.index}
                        </span>
                        {isCurrent && <Badge variant="red">Current</Badge>}
                        <Badge variant={STATUS_BADGE[status]}>{status}</Badge>
                        <span className="text-[11px] font-medium tabular-nums text-ink-muted">
                          <span className="md:hidden">
                            {formatShortDateRange(week.startDate, week.endDate)}
                          </span>
                          <span className="hidden md:inline">
                            {week.startDate} → {week.endDate}
                          </span>
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-extrabold text-ink sm:text-base">
                        {week.title}
                      </h3>
                      <p className="text-xs text-ink-muted">{week.theme}</p>
                    </div>
                  </button>

                  <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                    <div className="w-36">
                      <ProgressBar
                        value={prog.percent}
                        variant="month"
                        month={monthNum}
                        size="sm"
                        showLabel
                        label={`${prog.done}/${prog.total}`}
                      />
                    </div>
                    <Link to={`/week/${week.index}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Week Page
                      </Button>
                    </Link>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: reduced ? 0.08 : 0.22, ease: 'easeOut' }}
                      className="overflow-hidden border-t border-black/5 bg-white"
                    >
                      <div className="p-4 sm:p-5">
                        {weekTasks.length === 0 ? (
                          <p className="text-xs text-ink-muted">No tasks in this week yet.</p>
                        ) : (
                          <ul className="space-y-2">
                            {weekTasks.map((task) => (
                              <li
                                key={task.id}
                                className={`flex min-h-[52px] flex-col gap-2 rounded-xl border px-3.5 py-2.5 transition-[opacity,background-color] duration-200 sm:flex-row sm:items-center sm:justify-between ${
                                  task.done
                                    ? 'border-black/5 bg-gray-50/80 opacity-80'
                                    : `${mt.tintClass} ${mt.borderClass}`
                                }`}
                              >
                                <Checkbox
                                  size="lg"
                                  month={monthNum}
                                  checked={task.done}
                                  onChange={(checked) => void toggleTask(task.id, checked)}
                                  label={task.title}
                                  className="min-w-0 flex-1 text-sm"
                                />
                                <div className="flex shrink-0 items-center gap-1.5 pl-10 sm:pl-0">
                                  <Badge variant={TYPE_BADGE[task.type]}>{task.type}</Badge>
                                  <span className="text-[11px] font-semibold tabular-nums text-ink-muted">
                                    {task.estMinutes}m
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
