// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-D7MNHTT2Z4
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
import { InkProgressBar, MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
import { SkeletonCard, useToast } from '@/components/ui';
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

  const todayDone = plan.tasksForToday.filter((t) => t.done).length;
  const todayTotal = plan.tasksForToday.length;
  const missionPct =
    todayTotal > 0
      ? Math.round((todayDone / todayTotal) * 100)
      : Math.min(100, Math.round((plan.hoursLoggedToday / Math.max(0.5, plan.targetHours)) * 100));

  return (
    <section
      aria-label="Smart Today Command Center"
      data-testid="smart-today-section"
      className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left 7 cols: Today's Mission (pink paper card matching reference) */}
      <PaperCard
        tint="rose"
        hero
        padding="md"
        className="flex flex-col justify-between gap-4 lg:col-span-7"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 sm:flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StickerBadge tone="red">
                <Target className="h-3 w-3" aria-hidden="true" />
                Today&apos;s Mission · {plan.shortDay}
              </StickerBadge>
              <StickerBadge tone="yellow">
                <Flame className="h-3 w-3 text-nb-red" aria-hidden="true" />
                {streaks.currentStreak}d Streak
              </StickerBadge>
              <StickerBadge tone="sky" className="shrink-0">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {rewards?.freezeTokens ?? 1} Freeze
              </StickerBadge>
            </div>
            <h2 className="mt-2.5 font-heading text-xl font-bold text-nb-ink sm:text-2xl">
              {plan.focus}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MarkerButton
              variant="secondary"
              size="sm"
              onClick={() => {
                playSfx('pop');
                setWeeklyStoryOpen(true);
              }}
              data-testid="open-weekly-story-btn"
            >
              <Tv className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
              {isSunday ? 'Sunday Wrap-Up!' : 'Weekly Story'}
            </MarkerButton>
            <MarkerButton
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
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Start Focus
            </MarkerButton>
          </div>
        </div>

        {/* Mission Progress Bar (x / y tasks matching reference) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-mono text-xs font-medium text-nb-ink">
            <span>
              {todayTotal > 0
                ? `${todayDone} / ${todayTotal} tasks`
                : `${plan.hoursLoggedToday.toFixed(1)}h / ${plan.targetHours}h today`}
            </span>
            <span className="tabular-nums font-semibold">{missionPct}%</span>
          </div>
          <InkProgressBar value={missionPct} color="var(--marker-red)" />
        </div>

        {/* Next Best Action Spotlight */}
        <div
          data-testid="next-best-action-card"
          data-priority-kind={nextBest.kind}
          className="rounded-[10px] border border-nb-border bg-nb-paper p-3.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <StickerBadge tone="neutral">
              <Sparkles className="h-3 w-3 shrink-0 text-nb-red" aria-hidden="true" />
              Next Best Action
            </StickerBadge>
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-nb-ink-2">
              {nextBest.badge}
            </span>
          </div>
          <p className="mt-2 font-heading text-base font-bold text-nb-ink">
            {nextBest.title}
          </p>
          <p className="mt-0.5 text-xs text-nb-ink-2">{nextBest.subtitle}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {nextBest.task && (
              <MarkerButton
                variant="highlighter"
                size="sm"
                onClick={() =>
                  openFocusWithTask({ id: nextBest.task!.id, title: nextBest.task!.title })
                }
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Focus on this
              </MarkerButton>
            )}
            <MarkerButton
              variant="secondary"
              size="sm"
              onClick={() => navigate(nextBest.route)}
            >
              {nextBest.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </MarkerButton>
            <MarkerButton
              variant="ghost"
              size="sm"
              onClick={() => openA2zAddModal({ mode: 'single' })}
              data-testid="today-add-a2z-problem-btn"
            >
              + Add problem solved
            </MarkerButton>
          </div>
        </div>

        {canFreezeYesterday && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-nb-sky bg-[var(--tint-sky)] px-3 py-2 text-xs">
            <span className="font-semibold text-nb-ink">
              Missed {yesterdayKey}? Protect your streak with 1 weekly Freeze shield!
            </span>
            <MarkerButton
              variant="secondary"
              size="sm"
              disabled={freezing}
              onClick={() => void handleUseStreakFreeze()}
              data-testid="use-streak-freeze-btn"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-nb-ink" aria-hidden="true" />
              {freezing ? 'Freezing...' : 'Freeze Yesterday'}
            </MarkerButton>
          </div>
        )}
      </PaperCard>

      {/* Right 5 cols: Daily Quests */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        <DailyQuestsCard />
      </div>

      {/* Secondary Smart Cards below the primary fold row */}
      <div className="lg:col-span-6">
        <Suspense fallback={<SkeletonCard className="min-h-[96px]" />}>
          <TodayA2zSuggestionCard weekId={plan.currentWeekId} />
        </Suspense>
      </div>
      <div className="lg:col-span-6">
        <TopicQuizCard />
      </div>
    </section>
  );
}
