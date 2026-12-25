import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Code2,
  Flame,
  Minus,
  Pin,
  Play,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge, Button, Checkbox, Mascot, useToast, type MonthNumber } from '@/components/ui';
import { HERO_GREETINGS } from '@/data/copy';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { useDailyPlan } from '@/hooks/useDailyPlan';
import { TodayA2zSuggestionCard } from '@/features/a2z/TodayA2zSuggestionCard';
import { TopicQuizCard } from '@/features/quiz/TopicQuizCard';
import { useToggleTask } from '@/hooks/useRoadmapData';
import { playPraiseSound } from '@/lib/audio';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { PushStack, WaterfillLogo, type PushStackStep } from '@/motion';
import type { TaskType } from '@/types';
import { triggerWeekConfetti } from '@/utils/confetti';
import { loadCachedNotificationSettings } from '@/utils/streakNotifications';
import { CORE_TRACK_FILTER_OPTIONS, resolveTaskTrack, TRACK_META } from '@/utils/taskTrack';

const TYPE_BADGE: Record<TaskType, 'info' | 'warning' | 'gold' | 'success'> = {
  study: 'info',
  practice: 'warning',
  build: 'gold',
  revise: 'success',
};

function CountUpValue({
  value,
  decimals = 0,
  suffix = '',
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now();
    const duration = 450;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(value * progress);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  const shown = reduced ? value : display;

  return (
    <span className="tabular-nums">
      {shown.toFixed(decimals)}
      {suffix}
    </span>
  );
}

function TypewriterGreeting({ text, active }: { text: string; active: boolean }) {
  const reduced = usePrefersReducedMotion();
  const [count, setCount] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (!active || reduced) return;
    let i = 0;
    const resetId = window.setTimeout(() => setCount(0), 0);
    const id = window.setInterval(() => {
      i += 2;
      setCount(Math.min(text.length, i));
      if (i >= text.length) window.clearInterval(id);
    }, 22);
    return () => {
      window.clearTimeout(resetId);
      window.clearInterval(id);
    };
  }, [active, reduced, text]);

  return <>{reduced ? text : text.slice(0, count)}</>;
}

export function DailyBriefing() {
  const open = useRoadmapStore((s) => s.briefingOpen);
  const setOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const startFocusTimer = useRoadmapStore((s) => s.startFocusTimer);
  const plan = useDailyPlan();
  const toggleTask = useToggleTask();
  const toast = useToast();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dontShowAuto, setDontShowAuto] = useState(false);
  const [briefingStepIdx, setBriefingStepIdx] = useState(0);

  const handleHeaderTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const t = e.changedTouches[0];
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleHeaderTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dy = t.clientY - start.y;
    const dx = Math.abs(t.clientX - start.x);
    if (dy > 70 && dy > dx * 1.4) {
      handleClose();
    }
  };

  const handleClose = (disableAuto = dontShowAuto) => {
    void plan.markBriefingSeen(disableAuto);
    setOpen(false);
  };

  // Focus trap + ESC handler + scroll lock
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const root = dialogRef.current;
      if (!root) return;
      const focusables = root.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusables[0]?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dontShowAuto]);

  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);
  const openA2zAddModal = useRoadmapStore((s) => s.openA2zAddModal);
  const allStoreTasks = useRoadmapStore((s) => s.tasks);
  const [taskTrackFilter, setTaskTrackFilter] = useState<'all' | 'java' | 'dsa' | 'js'>('all');

  const briefingDisplayedTasks =
    taskTrackFilter === 'all'
      ? plan.tasksForToday
      : allStoreTasks
          .filter(
            (t) =>
              t.weekId === plan.currentWeekId &&
              resolveTaskTrack(t) === taskTrackFilter
          )
          .sort((a, b) => a.order - b.order);

  const handleStartStudying = () => {
    startFocusTimer(plan.targetHours);
    handleClose();
    toast.success(`Focus timer started (${plan.targetHours}h goal). Chalo phodte hain!`);
  };

  const handleLaunchPomodoro = (task?: { id: string; title: string }) => {
    handleClose();
    openFocusWithTask(task);
  };

  const handleViewWeek = () => {
    handleClose();
    navigate(`/week/${plan.currentWeekIndex}`);
  };

  const handleFindQuestions = () => {
    handleClose();
    navigate(`/practice?topic=${encodeURIComponent(plan.dsaTopic)}`);
  };

  const handleToggleBriefingTask = (taskId: string, checked: boolean) => {
    if (checked) {
      const completesTodaysPlan =
        plan.tasksForToday.length > 0 &&
        plan.tasksForToday.every((t) => (t.id === taskId ? true : t.done));
      const savesStreak = !plan.streak.hasActivityToday;

      if (completesTodaysPlan || savesStreak) {
        const prefs = useRoadmapStore.getState().preferences;
        const willPlayTaskScream = prefs?.soundPackEnabled !== false && (prefs?.soundPackVolume ?? 0.75) > 0.01;
        const notif = loadCachedNotificationSettings();
        if (!willPlayTaskScream && notif.playSound) {
          void playPraiseSound(notif.volume);
        }
        if (completesTodaysPlan) {
          triggerWeekConfetti();
          toast.success("Shabas beta! Today's Plan complete!");
        } else {
          toast.success('Shabas beta! Aaj ki streak save ho gayi!');
        }
      }
    }
    void toggleTask(taskId, checked);
  };

  const currentMonth = (plan.currentWeek?.month ?? 1) as MonthNumber;
  const hoursPct =
    plan.targetHours > 0
      ? Math.min(100, Math.round((plan.hoursLoggedToday / plan.targetHours) * 100))
      : 0;

  const briefingSteps: PushStackStep[] = [
    {
      id: 'goal',
      label: 'Goal',
      content: (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-red" aria-hidden="true" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                {plan.shortDay} Focus Goal
              </span>
            </div>
            <Badge variant="gold">{plan.focus}</Badge>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display text-xl font-black text-ink">
                <CountUpValue value={plan.hoursLoggedToday} decimals={1} suffix="h" />
                <span className="text-sm font-semibold text-ink-muted">
                  {' '}
                  / {plan.targetHours}h goal
                </span>
              </div>
              <p className="text-[11px] text-ink-muted">Logged today ({hoursPct}% of goal)</p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl border border-poster-border bg-poster-pink/50 p-1">
              <button
                type="button"
                aria-label="Decrease planned hours"
                disabled={plan.targetHours <= 0.5}
                onClick={() => void plan.setPlannedHours(plan.targetHours - 0.5)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint disabled:opacity-40 sm:min-h-[32px] sm:min-w-[32px]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[3.2rem] text-center text-xs font-extrabold tabular-nums text-ink">
                {plan.targetHours}h
              </span>
              <button
                type="button"
                aria-label="Increase planned hours"
                disabled={plan.targetHours >= 16}
                onClick={() => void plan.setPlannedHours(plan.targetHours + 0.5)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint disabled:opacity-40 sm:min-h-[32px] sm:min-w-[32px]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-200/85">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${hoursPct}%` }}
              transition={{ duration: reduced ? 0 : 0.55, ease: 'easeOut' }}
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #F59E0B 0%, #86D18B 55%, #3B82F6 100%)',
              }}
            />
          </div>

          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#F8DC88] bg-month-2-tint/50 px-3 py-2 text-xs font-bold italic text-ink">
            <Sparkles className="h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
            <span>&ldquo;{plan.motivationalLine}&rdquo;</span>
          </div>
        </div>
      ),
    },
    {
      id: 'tasks',
      label: 'Tasks',
      content: (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 pb-2.5">
            <div>
              <h3 className="font-display text-sm font-extrabold text-ink">
                What to Study Today (Week {plan.currentWeekIndex})
              </h3>
              <p className="text-[11px] text-ink-muted">
                Matched to {plan.shortDay} focus ({plan.focus}) · Pin tasks for today
              </p>
            </div>
            <Badge month={currentMonth}>
              {briefingDisplayedTasks.filter((t) => t.done).length}/{briefingDisplayedTasks.length}{' '}
              ticked
            </Badge>
          </div>

          <div
            className="mt-2.5 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter Daily Briefing tasks by track"
          >
            {CORE_TRACK_FILTER_OPTIONS.map((opt) => {
              const active = taskTrackFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTaskTrackFilter(opt.id)}
                  className={`min-h-[32px] rounded-full border-2 px-2.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                    active
                      ? opt.id === 'js'
                        ? 'border-[#1F2430] bg-[#FEF08A] text-[#713F12]'
                        : 'border-[#1F2430] bg-ribbon-red text-white'
                      : 'border-poster-border/60 bg-white text-ink-muted hover:text-ink dark:border-white/15 dark:bg-[#19202e]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {plan.edgeState === 'before-start' && (
            <div className="mt-3 rounded-xl bg-month-3-tint px-3 py-2 text-xs font-semibold text-[#13294B] dark:text-blue-200">
              Roadmap starts in {plan.daysUntilStart} day
              {plan.daysUntilStart === 1 ? '' : 's'}. Previewing Week 1 starter tasks below!
            </div>
          )}
          {plan.edgeState === 'all-done' && (
            <div className="mt-3 rounded-xl bg-month-5-tint px-3 py-2 text-xs font-semibold text-[#153620] dark:text-emerald-200">
              Sabhi 24 weeks complete! Portfolio polish aur mock interviews par focus karo.
            </div>
          )}
          {plan.edgeState === 'week-finished' && (
            <div className="mt-3 rounded-xl bg-month-2-tint px-3 py-2 text-xs font-semibold text-[#7A4900] dark:text-amber-200">
              Week {plan.currentWeekIndex} complete! DSA Revisit queue clear karo ya Week{' '}
              {Math.min(24, plan.currentWeekIndex + 1)} preview karo.
            </div>
          )}
          {plan.edgeState === 'after-end' && (
            <div className="mt-3 rounded-xl bg-month-1-tint px-3 py-2 text-xs font-semibold text-brand-red-deep">
              24-week window complete — remaining tasks wrap up karo ya Settings me Start Date
              adjust karo.
            </div>
          )}

          {briefingDisplayedTasks.length > 0 ? (
            <ul className="mt-3 max-h-[240px] space-y-2 overflow-y-auto pr-1">
              {briefingDisplayedTasks.map((task) => {
                const pinned = task.plannedForDate === plan.todayKey;
                const trackMeta = TRACK_META[resolveTaskTrack(task)];
                return (
                  <li
                    key={task.id}
                    className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      task.done
                        ? 'border-black/5 bg-gray-50/80'
                        : 'border-poster-border/70 bg-poster-pink/40'
                    }`}
                  >
                    <Checkbox
                      month={currentMonth}
                      checked={task.done}
                      onChange={(checked) => handleToggleBriefingTask(task.id, checked)}
                      label={task.title}
                      className="min-w-0 flex-1"
                    />
                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      <Badge variant={trackMeta.badgeVariant}>{trackMeta.label}</Badge>
                      <Badge variant={TYPE_BADGE[task.type]}>{task.type}</Badge>
                      {!task.done && (
                        <button
                          type="button"
                          aria-label={`Focus on ${task.title}`}
                          title="Open Pomodoro Focus Mode"
                          onClick={() => handleLaunchPomodoro({ id: task.id, title: task.title })}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-brand-red/10 px-2 py-1 text-[11px] font-extrabold text-brand-red-deep hover:bg-brand-red hover:text-white"
                        >
                          <Play className="h-3 w-3 fill-current" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={
                          pinned ? `Unpin ${task.title}` : `Plan ${task.title} for today`
                        }
                        title={pinned ? 'Pinned for today' : 'Plan for today'}
                        onClick={() => void plan.togglePinForToday(task.id, pinned)}
                        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 transition-colors sm:min-h-0 sm:min-w-0 sm:p-1 ${
                          pinned
                            ? 'bg-brand-red text-white'
                            : 'text-ink-muted hover:bg-white hover:text-ink'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl border border-dashed border-poster-border px-3 py-4 text-center text-xs text-ink-muted">
              No {taskTrackFilter === 'all' ? '' : `${taskTrackFilter.toUpperCase()} `}tasks left in
              Week {plan.currentWeekIndex}.
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'dsa',
      label: 'DSA',
      content: (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-[#F8DC88] bg-month-2-tint/70 p-3.5">
            <div>
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <h3 className="font-display text-sm font-extrabold text-ink">DSA Goal Today</h3>
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Suggested focus for {plan.currentWeekId.toUpperCase()}:
              </p>
              <div className="mt-1 font-display text-sm font-extrabold text-ink">
                {plan.dsaTopic}
              </div>
            </div>
            <div className="mt-3">
              <Button
                size="sm"
                variant="gold"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={handleFindQuestions}
              >
                Find questions
              </Button>
            </div>
          </div>

          <div
            className={`rounded-xl border p-3.5 ${
              plan.overdueTasks.length > 0
                ? 'border-poster-border bg-month-1-tint/85'
                : 'border-black/5 bg-poster-pink/35'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`h-4 w-4 ${
                  plan.overdueTasks.length > 0 ? 'text-brand-red' : 'text-ink-muted'
                }`}
                aria-hidden="true"
              />
              <h3 className="font-display text-sm font-extrabold text-ink">
                Overdue / Late ({plan.overdueTasks.length})
              </h3>
            </div>

            {plan.overdueTasks.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">
                Zero overdue tasks from earlier weeks. Clean slate!
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-xs">
                {plan.overdueTasks.slice(0, 4).map(({ task, weekIndex }) => (
                  <li key={task.id} className="flex items-center gap-1.5 truncate">
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        navigate(`/week/${weekIndex}`);
                      }}
                      className="inline-flex min-h-[44px] items-center truncate text-left font-semibold text-brand-red-deep hover:underline sm:min-h-0"
                    >
                      W{weekIndex}: {task.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2.5 sm:col-span-2">
            <TodayA2zSuggestionCard weekId={plan.currentWeekId} onNavigate={handleClose} />
            <Button
              type="button"
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                handleClose();
                openA2zAddModal({ mode: 'single' });
              }}
              data-testid="briefing-add-custom-a2z-btn"
              className="w-full sm:w-auto"
            >
              Add problem I solved today
            </Button>
          </div>
        </div>
      ),
    },
    {
      id: 'quiz',
      label: 'Topic Quiz',
      content: <TopicQuizCard inBriefing onLaunched={handleClose} />,
    },
    {
      id: 'streak',
      label: 'Streak',
      content: (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
            plan.streak.hasActivityToday
              ? 'border-[#B7E4BC] bg-month-5-tint'
              : 'border-brand-red/50 bg-month-1-tint'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-brand-red" aria-hidden="true" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                Study Streak Status
              </span>
            </div>
            <div className="flex items-baseline gap-3">
              <div className="font-display text-3xl font-black text-ink">
                <CountUpValue value={plan.streak.currentStreak} suffix="d" />
              </div>
              <span className="text-xs font-bold text-ink-muted">
                Longest: {plan.streak.longestStreak}d
              </span>
            </div>
            <p className="text-xs font-semibold text-ink">
              {plan.streak.hasActivityToday
                ? 'Aaj ki activity logged hai — streak safe! 🔥'
                : 'Aaj abhi zero activity hai — ek task ya 15m log se streak bachao!'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <WaterfillLogo
              shape="flame"
              progress={hoursPct / 100}
              size={44}
              colour={plan.streak.hasActivityToday ? '#F97316' : '#DC2626'}
              accentColour="#FDE047"
              enableTilt={false}
            />
            <Mascot
              mood={plan.streak.hasActivityToday ? 'celebrating' : 'worried'}
              size="sm"
            />
          </div>
        </div>
      ),
    },
  ];

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="briefing-heading"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => handleClose()}
            className="fixed inset-0 bg-ink/55 backdrop-blur-sm"
          />

          {/* Modal / Full-Screen Mobile Bottom Sheet with swipe-down header dismiss */}
          <motion.div
            ref={dialogRef}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
            transition={{ duration: reduced ? 0.08 : 0.24, ease: 'easeOut' }}
            style={{ maxHeight: '94dvh' }}
            className="relative z-10 flex h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-poster-lg border border-poster-border bg-white shadow-poster dark:border-white/10 dark:bg-[#151a26] sm:h-auto sm:max-h-[90vh] sm:rounded-poster-lg"
          >
            {/* Mobile Swipe-Down Drag Handle + Poster Header */}
            <div
              onTouchStart={handleHeaderTouchStart}
              onTouchEnd={handleHeaderTouchEnd}
              className="shrink-0 bg-ribbon-red text-white"
            >
              <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-white/45" />
              </div>

              <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex items-start gap-3">
                  <motion.div
                    animate={
                      reduced
                        ? undefined
                        : { rotate: [0, -7, 8, -5, 4, 0], y: [0, -2, 0] }
                    }
                    transition={
                      reduced ? undefined : { duration: 1.2, repeat: Infinity, repeatDelay: 2.5 }
                    }
                    className="shrink-0 rounded-2xl border-2 border-[#1F2430] bg-white p-1 shadow-sticker-sm"
                  >
                    <Mascot mood="cheering" size="sm" animate={false} />
                  </motion.div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider">
                        Today&apos;s Briefing
                      </span>
                      <span className="text-xs font-semibold opacity-90">
                        {plan.todayDateLabel}
                      </span>
                    </div>
                    <h2
                      id="briefing-heading"
                      className="mt-1 font-display text-lg font-extrabold leading-snug sm:text-xl"
                    >
                      <TypewriterGreeting text={plan.greeting} active={open} />
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-white/90">
                      {HERO_GREETINGS.briefingSub}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleClose()}
                  aria-label="Close Daily Briefing"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable PushStack Briefing Deck (Goal -> Tasks -> DSA -> Streak) */}
            <div className="flex-1 overflow-y-auto bg-poster-pink/30 p-4 sm:p-6">
              <PushStack
                mode="step-deck"
                steps={briefingSteps}
                activeIndex={briefingStepIdx}
                onChangeIndex={setBriefingStepIdx}
                completeLabel="Start studying"
                onComplete={handleStartStudying}
              />
            </div>

            {/* Thumb-friendly Footer Controls */}
            <div
              className="flex shrink-0 flex-col gap-3 border-t border-black/5 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#151a26] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6"
              style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
            >
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-ink-muted sm:min-h-[36px]">
                <input
                  type="checkbox"
                  checked={dontShowAuto}
                  onChange={(e) => setDontShowAuto(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-brand-red focus:ring-brand-red"
                />
                <span>Don&apos;t show automatically</span>
              </label>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <Button
                  size="md"
                  variant="ghost"
                  onClick={() => handleClose()}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  Skip for now
                </Button>
                <Button
                  size="md"
                  variant="outline"
                  onClick={handleViewWeek}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  View full week
                </Button>
                <Button
                  size="md"
                  variant="gold"
                  leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                  onClick={() => handleLaunchPomodoro()}
                  className="min-h-[44px] sm:min-h-[36px]"
                >
                  Focus Timer
                </Button>
                <Button
                  size="lg"
                  variant="primary"
                  leftIcon={<Play className="h-4 w-4" />}
                  onClick={handleStartStudying}
                  className="col-span-2 min-h-[48px] w-full sm:col-span-1 sm:min-h-[36px] sm:w-auto"
                >
                  Start studying
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
