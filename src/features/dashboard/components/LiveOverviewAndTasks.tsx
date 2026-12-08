import { useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Code2, Compass, Share2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  CountUp,
  EmptyState,
  Mascot,
  MONTH_THEMES,
  ProgressRing,
  PulseFlame,
  RevealSection,
  Skeleton,
  TaskTypeIllustration,
  useToast,
  type MonthNumber,
} from '@/components/ui';
import { ERROR_COPY } from '@/data/copy';
import { useStreakNotifications } from '@/hooks/useStreakNotifications';
import { shareProgressSummary } from '@/utils/share';
import {
  useLogs,
  useRoadmapMetrics,
  useSaveStudyLog,
  useToggleTask,
  useWeeks,
} from '@/hooks/useRoadmapData';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { OrbitText, WaterfillLogo } from '@/motion';
import type { TaskType, WeekStatus } from '@/types';
import {
  formatDateKey,
  getCompletedTaskTitlesForDate,
  getTimetableForDate,
} from '@/utils';

const TYPE_BADGE: Record<TaskType, 'info' | 'warning' | 'gold' | 'success'> = {
  study: 'info',
  practice: 'warning',
  build: 'gold',
  revise: 'success',
};

const STATUS_BADGE: Record<WeekStatus, 'success' | 'danger' | 'info' | 'default'> = {
  Done: 'success',
  Late: 'danger',
  'In Progress': 'info',
  Upcoming: 'default',
};

const QUICK_HOURS = [1, 2, 3.5, 4];

export function LiveOverviewAndTasks() {
  const { weeks, loading } = useWeeks();
  const { logs } = useLogs();
  const {
    dailyTargetHours,
    currentWeekIndex,
    overall,
    tasksByWeek,
    weekProgress,
    weekStatus,
    dsaSolvedCount,
    projectsByMonth,
    streaks,
    hoursSummary,
  } = useRoadmapMetrics();
  const { xp } = useGamificationStats();
  const totalProjectsDone = Object.values(projectsByMonth).reduce((s, p) => s + p.done, 0);
  const totalProjectsCount = Math.max(
    3,
    Object.values(projectsByMonth).reduce((s, p) => s + p.total, 0)
  );
  const toggleTask = useToggleTask();
  const saveLog = useSaveStudyLog();
  const { report: streakReport } = useStreakNotifications();
  const toast = useToast();

  const todayKey = formatDateKey(new Date());
  const todayPlan = getTimetableForDate(new Date());
  const existingTodayLog = logs.find((l) => l.date === todayKey);

  const [quickHours, setQuickHours] = useState(
    String(existingTodayLog?.hoursStudied ?? dailyTargetHours)
  );
  const [quickNote, setQuickNote] = useState(existingTodayLog?.note ?? '');
  const todaySyncKey = `${todayKey}|${existingTodayLog?.hoursStudied ?? dailyTargetHours}|${existingTodayLog?.note ?? ''}`;
  const [prevTodaySyncKey, setPrevTodaySyncKey] = useState(todaySyncKey);
  if (todaySyncKey !== prevTodaySyncKey) {
    setPrevTodaySyncKey(todaySyncKey);
    setQuickHours(String(existingTodayLog?.hoursStudied ?? dailyTargetHours));
    setQuickNote(existingTodayLog?.note ?? '');
  }
  const [savingToday, setSavingToday] = useState(false);
  const [shakeQuickLog, setShakeQuickLog] = useState(false);
  const taskTouchRef = useRef<{ x: number; y: number } | null>(null);

  const currentWeek = weeks.find((w) => w.index === currentWeekIndex);
  const currentWeekId = currentWeek?.id ?? `w${currentWeekIndex}`;
  const currentMonth = (currentWeek?.month ?? 1) as MonthNumber;
  const currentTasks = tasksByWeek[currentWeekId] ?? [];
  const currentProg = weekProgress[currentWeekId] ?? { done: 0, total: 0, percent: 0 };
  const currentStatus = weekStatus[currentWeekId] ?? 'Upcoming';

  const handleQuickLogSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(quickHours);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 24) {
      setShakeQuickLog(true);
      window.setTimeout(() => setShakeQuickLog(false), 400);
      toast.error(ERROR_COPY.invalidHours);
      return;
    }

    const allTasks = Object.values(tasksByWeek).flat();
    const autoTopics = getCompletedTaskTitlesForDate(allTasks, todayKey);
    const mergedTopics = Array.from(
      new Set([...(existingTodayLog?.topicsDone ?? []), ...autoTopics])
    );

    setSavingToday(true);
    try {
      await saveLog({
        date: todayKey,
        hoursStudied: Math.round(parsed * 10) / 10,
        focusArea: existingTodayLog?.focusArea || todayPlan.focus,
        topicsDone: mergedTopics,
        mood: existingTodayLog?.mood || '🙂 Good',
        note: quickNote.trim(),
      });
    } finally {
      setSavingToday(false);
    }
  };

  const handleShareProgress = async () => {
    const shareText = `AI Engineering Roadmap: ${overall.percent}% complete (${overall.done}/${overall.total} tasks), Week ${currentWeekIndex}/24, ${streaks.currentStreak}-day study streak, ${dsaSolvedCount} DSA solved.`;
    const outcome = await shareProgressSummary({
      title: 'My AI Roadmap Progress',
      text: shareText,
    });
    if (outcome === 'copied') {
      toast.success('Progress summary copied to clipboard!');
    } else if (outcome === 'shared') {
      toast.success('Progress shared!');
    }
  };

  return (
    <RevealSection>
      <section
        aria-label="Live progress, streak, and today's tasks"
        className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
      {/* Left: Current Week + 2x2 Stats Grid + Log Today Quick Widget */}
      <Card accent="red" radius="md" className="flex min-w-0 w-full max-w-full flex-col justify-between gap-4 overflow-hidden lg:col-span-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="red">Week {currentWeekIndex} of 24</Badge>
              <Badge variant={STATUS_BADGE[currentStatus]}>{currentStatus}</Badge>
            </div>
            <button
              type="button"
              onClick={() => void handleShareProgress()}
              aria-label="Share roadmap progress"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-poster-border bg-white px-2.5 py-1 text-xs font-bold text-ink transition-colors hover:border-brand-red hover:text-brand-red active:scale-[0.97] dark:border-white/15 dark:bg-[#19202e] sm:min-h-[34px]"
            >
              <Share2 className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>
          <h3 className="mt-1.5 font-display text-base font-extrabold leading-snug text-ink sm:text-lg">
            {currentWeek?.title ?? `Week ${currentWeekIndex}`}
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            {currentWeek
              ? `${currentWeek.startDate} → ${currentWeek.endDate}`
              : 'Loading schedule...'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Link
              to={`/week/${currentWeekIndex}`}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-brand-red-deep hover:underline"
            >
              <span>Open Week {currentWeekIndex}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/practice"
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-[#D97706] hover:underline"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice Finder</span>
            </Link>
          </div>
        </div>

        {/* 2x2 Tap-Friendly Stats Grid (Mobile -> Desktop) */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to="/roadmap"
            className="flex min-h-[118px] flex-col items-center justify-center gap-1.5 rounded-xl border border-poster-border/70 bg-poster-pink/45 p-2.5 text-center transition-colors hover:bg-month-1-tint/70 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:gap-2.5 sm:p-3 sm:text-left"
          >
            {loading ? (
              <Skeleton variant="circle" className="h-14 w-14 shrink-0" />
            ) : (
              <OrbitText
                text={`STREAK ${streaks.currentStreak} • DSA ${dsaSolvedCount}/120 • PROJ ${totalProjectsDone}/${totalProjectsCount} • LVL ${xp.level}`}
                radius={34}
                speed={22}
                fontSize={5.5}
                colour="#D7263D"
                ariaLabel={`Streak ${streaks.currentStreak} days, DSA ${dsaSolvedCount} of 120, Projects ${totalProjectsDone} of ${totalProjectsCount}, Level ${xp.level}`}
              >
                <ProgressRing
                  value={overall.percent}
                  size={48}
                  strokeWidth={5}
                  sublabel={`${overall.percent}%`}
                />
              </OrbitText>
            )}
            <div className="min-w-0">
              <div className="font-display text-xs font-extrabold text-ink">Roadmap</div>
              <div className="mt-0.5 text-[11px] font-semibold tabular-nums text-ink-muted">
                {overall.done}/{overall.total} done
              </div>
            </div>
          </Link>

          <Link
            to="/log"
            className={`flex min-h-[118px] flex-col justify-center rounded-xl border-2 p-2.5 text-center transition-colors ${
              streakReport.status === 'at_risk' || streakReport.status === 'broken'
                ? 'border-brand-red/50 bg-month-1-tint/80 hover:bg-month-1-tint dark:border-brand-red/50'
                : 'border-[#1F2430]/15 bg-month-1-tint/60 hover:bg-month-1-tint'
            }`}
          >
            <div className="mx-auto flex items-center justify-center gap-1">
              <OrbitText
                text="KEEP THE STREAK ALIVE"
                radius={28}
                speed={Math.max(6, 20 - Math.min(13, streaks.currentStreak))}
                fontSize={5.5}
                colour={
                  streakReport.status === 'at_risk' || streakReport.status === 'broken'
                    ? '#DC2626'
                    : '#D97706'
                }
                ariaLabel="Keep the streak alive"
              >
                <PulseFlame
                  active={streaks.currentStreak > 0}
                  streakLength={streaks.currentStreak}
                >
                  <WaterfillLogo
                    shape="flame"
                    progress={
                      dailyTargetHours > 0
                        ? Math.min(1, (existingTodayLog?.hoursStudied ?? 0) / dailyTargetHours)
                        : 0
                    }
                    size={36}
                    colour={
                      streakReport.status === 'at_risk' || streakReport.status === 'broken'
                        ? '#DC2626'
                        : '#F97316'
                    }
                    accentColour="#FDE047"
                    enableTilt={false}
                    label={`Today study hours ${(existingTodayLog?.hoursStudied ?? 0).toFixed(1)} of ${dailyTargetHours}h target`}
                  />
                </PulseFlame>
              </OrbitText>
              <Mascot
                mood={
                  streakReport.status === 'safe'
                    ? 'celebrating'
                    : streakReport.status === 'at_risk' || streakReport.status === 'broken'
                      ? 'worried'
                      : 'happy'
                }
                size={26}
                animate={false}
              />
            </div>
            <div className="toy-stat-number mt-0.5 text-lg tabular-nums text-ink">
              <CountUp value={streaks.currentStreak} suffix="d" />
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">
              {(existingTodayLog?.hoursStudied ?? 0).toFixed(1)}/{dailyTargetHours}h · Best{' '}
              {streaks.longestStreak}d
            </div>
          </Link>

          <Link
            to="/dsa"
            className="toy-card flex min-h-[96px] flex-col justify-center rounded-xl border-[#1F2430]/20 bg-month-2-tint/75 p-3 text-center transition-colors hover:bg-month-2-tint dark:border-amber-400/35"
          >
            <Code2 className="mx-auto h-4 w-4 text-[#D97706]" aria-hidden="true" />
            <div className="toy-stat-number mt-1 text-lg tabular-nums text-ink">
              <CountUp value={dsaSolvedCount} />
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">DSA Solved</div>
          </Link>

          <Link
            to="/log"
            className="toy-card flex min-h-[96px] flex-col justify-center rounded-xl border-[#1F2430]/20 bg-month-3-tint/75 p-3 text-center transition-colors hover:bg-month-3-tint dark:border-blue-400/35"
          >
            <Clock className="mx-auto h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <div className="toy-stat-number mt-1 text-lg tabular-nums text-ink">
              <CountUp value={hoursSummary.totalHours} decimals={1} suffix="h" />
            </div>
            <div className="text-[11px] font-semibold text-ink-muted">
              W{currentWeekIndex}: {hoursSummary.currentWeekHours}h
            </div>
          </Link>
        </div>

        {/* Quick "Log Today" Widget */}
        <form
          onSubmit={handleQuickLogSubmit}
          className={`rounded-xl border border-poster-border/70 bg-poster-pink/55 p-3 ${
            shakeQuickLog ? 'animate-shake' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-ink">
              Log Today ({todayPlan.shortDay})
            </span>
            <Link to="/log" className="text-[11px] font-bold text-brand-red-deep hover:underline">
              Heatmap &amp; Full Log →
            </Link>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {QUICK_HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setQuickHours(String(h))}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[28px] sm:min-w-0 sm:px-2.5 sm:py-0.5 sm:text-[11px] ${
                  Number(quickHours) === h
                    ? 'bg-brand-red text-white'
                    : 'bg-white text-ink-muted hover:text-ink'
                }`}
              >
                {h}h
              </button>
            ))}
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={24}
              aria-label="Hours studied today"
              value={quickHours}
              onChange={(e) => setQuickHours(e.target.value)}
              className="ml-auto min-h-[44px] w-20 rounded-lg border border-poster-border bg-white px-2 py-1.5 text-center text-base font-bold tabular-nums text-ink focus:border-brand-red focus:outline-none sm:min-h-0 sm:w-16 sm:py-1 sm:text-xs"
            />
          </div>

          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder={`Note (${todayPlan.focus})...`}
              className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-poster-border/80 bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-0 sm:px-2.5 sm:py-1.5 sm:text-xs"
            />
            <Button type="submit" variant="primary" size="sm" loading={savingToday}>
              {existingTodayLog ? 'Update' : 'Log'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Right: Today's Tasks Checklist */}
      <Card accent="red" radius="md" className="min-w-0 w-full max-w-full overflow-hidden lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-3">
          <div>
            <h3 className="font-display text-base font-extrabold text-ink">
              Today&apos;s Tasks ({currentWeekId.toUpperCase()})
            </h3>
            <p className="text-xs text-ink-muted">
              {todayPlan.shortDay} focus: <strong className="text-ink">{todayPlan.focus}</strong> ·{' '}
              ~{todayPlan.hours} hrs target
            </p>
          </div>
          <Badge month={currentMonth}>
            {currentProg.done}/{currentProg.total} done
          </Badge>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5">
            <Skeleton variant="text" />
            <Skeleton variant="text" />
            <Skeleton variant="text" />
          </div>
        ) : currentTasks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              illustration="roadmap"
              title={`No tasks in Week ${currentWeekIndex}`}
              description="Add tasks in the Week view or reset your starter schedule in Settings."
              actionLabel={`Open Week ${currentWeekIndex}`}
              actionTo={`/week/${currentWeekIndex}`}
            />
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {currentTasks.map((task) => {
              const handleRowTouchStart = (e: TouchEvent<HTMLLIElement>) => {
                const t = e.changedTouches[0];
                taskTouchRef.current = { x: t.clientX, y: t.clientY };
              };
              const handleRowTouchEnd = (e: TouchEvent<HTMLLIElement>) => {
                const start = taskTouchRef.current;
                taskTouchRef.current = null;
                if (!start || task.done) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - start.x;
                const dy = Math.abs(t.clientY - start.y);
                if (dx > 64 && dx > dy * 1.5) {
                  void toggleTask(task.id, true);
                  toast.success(`Completed: ${task.title}`);
                }
              };

              return (
                <li
                  key={task.id}
                  onTouchStart={handleRowTouchStart}
                  onTouchEnd={handleRowTouchEnd}
                  className={`flex min-h-[52px] flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition-[opacity,background-color,border-color] duration-200 sm:flex-nowrap ${
                    task.done
                      ? 'border-black/5 bg-gray-50/80 opacity-80'
                      : `${MONTH_THEMES[currentMonth].tintClass} ${MONTH_THEMES[currentMonth].borderClass}`
                  }`}
                >
                  <Checkbox
                    month={currentMonth}
                    checked={task.done}
                    onChange={(checked) => void toggleTask(task.id, checked)}
                    label={task.title}
                    className="min-h-[40px] min-w-0 flex-1 basis-full items-center text-sm sm:basis-auto"
                  />
                  <div className="flex shrink-0 items-center gap-1.5">
                    <TaskTypeIllustration type={task.type} size={22} />
                    <Badge variant={TYPE_BADGE[task.type]}>{task.type}</Badge>
                    <span className="hidden text-[11px] font-semibold tabular-nums text-ink-muted sm:inline">
                      {task.estMinutes}m
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      </section>
    </RevealSection>
  );
}
