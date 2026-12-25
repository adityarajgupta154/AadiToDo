import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { subDays } from 'date-fns';
import {
  ArrowRight,
  Flame,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  Tv,
} from 'lucide-react';
import { Button, SkeletonCard, useToast } from '@/components/ui';
import { DailyQuestsCard } from '@/components/gamification/DailyQuestsCard';
import { TopicQuizCard } from '@/features/quiz/TopicQuizCard';

const TodayA2zSuggestionCard = lazy(() =>
  import('@/features/a2z/TodayA2zSuggestionCard').then((m) => ({
    default: m.TodayA2zSuggestionCard,
  }))
);
import { useAuth } from '@/features/auth/useAuth';
import { useDailyPlan } from '@/hooks/useDailyPlan';
import { useLeetCode, useRewards, useRoadmapMetrics, useTasks } from '@/hooks/useRoadmapData';
import { saveRewardsProfile } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { RewardsProfileDoc } from '@/types';
import { resolveNextBestAction } from '@/utils/dailyPlan';
import { getCurrentWeekKey } from '@/utils/gamification';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateKey } from '@/utils/progress';

export function SmartTodaySection() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const plan = useDailyPlan();
  const { streaks, activityMap } = useRoadmapMetrics();
  const { tasks } = useTasks();
  const { questions } = useLeetCode();
  const rewards = useRewards();

  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);
  const setWeeklyStoryOpen = useRoadmapStore((s) => s.setWeeklyStoryOpen);
  const openA2zAddModal = useRoadmapStore((s) => s.openA2zAddModal);
  const [freezing, setFreezing] = useState(false);

  const today = new Date();
  const todayKey = plan.todayKey;
  const yesterdayKey = formatDateKey(subDays(today, 1));
  const twoDaysAgoKey = formatDateKey(subDays(today, 2));
  const isSunday = today.getDay() === 0;

  const frozenSet = new Set(rewards?.frozenDateKeys ?? []);
  const canFreezeYesterday =
    Boolean(user) &&
    (rewards?.freezeTokens ?? 0) > 0 &&
    !activityMap.get(yesterdayKey)?.active &&
    !frozenSet.has(yesterdayKey) &&
    Boolean(activityMap.get(twoDaysAgoKey)?.active || frozenSet.has(twoDaysAgoKey));

  const nextBest = useMemo(
    () =>
      resolveNextBestAction({
        overdueTasks: plan.overdueTasks,
        tasksForToday: plan.tasksForToday,
        questions,
        tasks,
        currentWeekId: plan.currentWeekId,
        dsaTopic: plan.dsaTopic,
        todayKey,
      }),
    [plan.currentWeekId, plan.dsaTopic, plan.overdueTasks, plan.tasksForToday, questions, tasks, todayKey]
  );

  const handleUseStreakFreeze = async () => {
    if (!user || !canFreezeYesterday || freezing) return;
    setFreezing(true);
    const nowIso = new Date().toISOString();
    const currentWeekKey = getCurrentWeekKey(today);
    const base: RewardsProfileDoc = rewards ?? {
      id: 'summary',
      bonusXp: 0,
      freezeTokens: 1,
      freezeWeekKey: currentWeekKey,
      frozenDateKeys: [],
      unlockedOutfits: ['classic'],
      lastCelebratedLevel: 1,
      updatedAt: nowIso,
    };

    const nextRewards = {
      bonusXp: base.bonusXp,
      freezeTokens: Math.max(0, base.freezeTokens - 1),
      freezeWeekKey: base.freezeWeekKey || currentWeekKey,
      frozenDateKeys: [...base.frozenDateKeys, yesterdayKey],
      unlockedOutfits: base.unlockedOutfits,
      lastCelebratedLevel: base.lastCelebratedLevel,
      updatedAt: nowIso,
    };

    try {
      await saveRewardsProfile(user.uid, nextRewards);
      useRoadmapStore.getState().setRewards({ id: 'summary', ...nextRewards });
      playSfx('pour', true);
      triggerHaptic('complete');
      toast.success(`Streak Freeze applied to ${yesterdayKey}! Shield protected.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not apply streak freeze.');
    } finally {
      setFreezing(false);
    }
  };

  const hoursPct = Math.min(100, Math.round((plan.hoursLoggedToday / Math.max(0.5, plan.targetHours)) * 100));

  return (
    <section
      aria-label="Smart Today Command Center"
      data-testid="smart-today-section"
      className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left 7 cols: Next Best Action + Today Plan + Focus Launch */}
      <div className="toy-card flex flex-col justify-between gap-4 rounded-2xl border-2 border-poster-border/90 bg-white p-4 dark:border-[#2E3B61] dark:bg-[#141B30] lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-brand-red">
                <Target className="h-3 w-3" />
                Today · {plan.shortDay}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-month-2-tint px-2.5 py-0.5 text-[11px] font-extrabold text-ink dark:bg-amber-500/20 dark:text-amber-200">
                <Flame className="h-3 w-3 text-brand-red" />
                {streaks.currentStreak}d Streak
              </span>
              <span
                title="Weekly Streak Freeze tokens"
                className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-900 dark:bg-sky-500/20 dark:text-sky-200"
              >
                <ShieldCheck className="h-3 w-3 text-sky-600 dark:text-sky-300" />
                {rewards?.freezeTokens ?? 1} Freeze
              </span>
            </div>
            <h2 className="mt-2 font-display text-lg font-black text-ink sm:text-xl">
              {plan.focus}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                playSfx('pop');
                setWeeklyStoryOpen(true);
              }}
              data-testid="open-weekly-story-btn"
            >
              <Tv className="h-3.5 w-3.5 text-brand-red" />
              {isSunday ? 'Sunday Wrap-Up!' : 'Weekly Story'}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                playSfx('pop');
                openFocusWithTask(
                  nextBest.task ? { id: nextBest.task.id, title: nextBest.task.title } : undefined
                );
              }}
              data-testid="today-start-focus-btn"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Focus
            </Button>
          </div>
        </div>

        {/* Next Best Action Spotlight */}
        <div
          data-testid="next-best-action-card"
          data-priority-kind={nextBest.kind}
          className="rounded-2xl border-2 border-[#1F2430] bg-gradient-to-br from-poster-pink via-white to-month-2-tint/50 p-3.5 shadow-[0_3px_0_rgba(31,36,48,0.14)] dark:border-amber-400/50 dark:from-[#1B2440] dark:via-[#141B30] dark:to-[#1F2544]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#1F2430]/20 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-brand-red dark:border-amber-300/30 dark:bg-[#0B1020]">
              <Sparkles className="h-3 w-3" />
              Next Best Action · {nextBest.badge}
            </span>
          </div>
          <p className="mt-1.5 font-display text-base font-extrabold text-ink">
            {nextBest.title}
          </p>
          <p className="text-xs font-medium text-ink-muted">{nextBest.subtitle}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {nextBest.task && (
              <Button
                variant="gold"
                size="sm"
                onClick={() =>
                  openFocusWithTask({ id: nextBest.task!.id, title: nextBest.task!.title })
                }
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Focus on this
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(nextBest.route)}
            >
              {nextBest.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openA2zAddModal({ mode: 'single' })}
              data-testid="today-add-a2z-problem-btn"
            >
              + Add problem I solved today
            </Button>
          </div>
        </div>

        {/* Today's Time Goal Progress + Streak Freeze Offer */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-ink-muted">Today&apos;s Study Goal</span>
            <span className="tabular-nums text-ink">
              {plan.hoursLoggedToday.toFixed(1)}h / {plan.targetHours}h ({hoursPct}%)
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              style={{ width: `${hoursPct}%` }}
              className="h-full rounded-full bg-brand-red transition-all duration-300"
            />
          </div>

          {canFreezeYesterday && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/50 bg-sky-50 px-3 py-2 text-xs dark:bg-sky-950/40">
              <span className="font-bold text-sky-900 dark:text-sky-200">
                Missed {yesterdayKey}? Protect your streak with 1 weekly Freeze shield!
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={freezing}
                onClick={() => void handleUseStreakFreeze()}
                data-testid="use-streak-freeze-btn"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
                {freezing ? 'Freezing...' : 'Freeze Yesterday'}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Right 5 cols: Daily Quests, DSA from A2Z & Topic Quiz */}
      <div className="space-y-4 lg:col-span-5">
        <DailyQuestsCard />
        <Suspense fallback={<SkeletonCard className="min-h-[96px]" />}>
          <TodayA2zSuggestionCard weekId={plan.currentWeekId} />
        </Suspense>
        <TopicQuizCard />
      </div>
    </section>
  );
}
