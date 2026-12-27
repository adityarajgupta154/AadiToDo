// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-J76X7756WH
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { InkProgressBar, MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
import { useToast } from '@/components/ui';
import { useA2zStore } from '@/features/a2z/a2zProgressStore';
import { useA2zCustomStore } from '@/features/a2z/a2zCustomStore';
import { useAuth } from '@/features/auth/useAuth';
import { saveDailyQuests, saveRewardsProfile } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useMotion } from '@/motion';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { RewardsProfileDoc } from '@/types';
import { triggerWeekConfetti } from '@/utils/confetti';
import {
  BONUS_CHEST_XP,
  countA2zDoneOnDate,
  evaluateDailyQuestsProgress,
  generateDailyQuests,
} from '@/utils/dailyQuests';
import { getCurrentWeekKey } from '@/utils/gamification';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateKey, getCurrentWeekIndex } from '@/utils/progress';

export function DailyQuestsCard() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  const tasks = useRoadmapStore((s) => s.tasks);
  const questions = useRoadmapStore((s) => s.leetcode);
  const logs = useRoadmapStore((s) => s.logs);
  const loading = useRoadmapStore((s) => s.loading);
  const todayQuests = useRoadmapStore((s) => s.todayQuests);
  const rewards = useRoadmapStore((s) => s.rewards);
  const quizAttempts = useRoadmapStore((s) => s.quizAttempts);
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);
  const a2zProgressBySection = useA2zStore((s) => s.progressBySection);
  const a2zCustomBySection = useA2zCustomStore((s) => s.customBySection);

  const [claiming, setClaiming] = useState(false);
  const lastSavedKeyRef = useRef<string | null>(null);

  const todayKey = formatDateKey(new Date());
  const currentWeekId = `w${getCurrentWeekIndex(profile?.startDate ?? todayKey)}`;
  const solvedQuestionIds = useMemo(
    () => new Set(questions.filter((q) => q.status === 'Solved').map((q) => q.id)),
    [questions]
  );
  const a2zDoneToday = useMemo(
    () => countA2zDoneOnDate(a2zProgressBySection, todayKey, a2zCustomBySection, solvedQuestionIds),
    [a2zCustomBySection, a2zProgressBySection, solvedQuestionIds, todayKey]
  );
  const quizDoneToday = useMemo(
    () =>
      quizAttempts.some((a) => {
        if (!a.finishedAt) return false;
        const localDate = formatDateKey(new Date(a.finishedAt));
        return localDate === todayKey || a.finishedAt.slice(0, 10) === todayKey;
      }),
    [quizAttempts, todayKey]
  );

  // Build or evaluate today's quests cleanly
  const evaluated = useMemo(() => {
    const base =
      todayQuests && todayQuests.dateKey === todayKey
        ? todayQuests
        : generateDailyQuests({
            dateKey: todayKey,
            currentWeekId,
            tasks,
            questions,
            includeA2zQuest: true,
          });
    return evaluateDailyQuestsProgress(base, {
      dateKey: todayKey,
      tasks,
      questions,
      logs,
      a2zProgressBySection,
      a2zCustomBySection,
    });
  }, [a2zCustomBySection, a2zProgressBySection, currentWeekId, logs, questions, tasks, todayKey, todayQuests]);

  // Persist new day's quests or updated quest progress idempotently
  useEffect(() => {
    if (!user || loading) return;
    const needCreate = !todayQuests || todayQuests.dateKey !== todayKey;
    if (!needCreate && !evaluated.changed) return;

    const fingerprint = `${user.uid}:${todayKey}:${evaluated.nextDoc.quests
      .map((q) => `${q.progress}/${q.completed}`)
      .join('|')}:${evaluated.nextDoc.bonusChestClaimed}`;
    if (lastSavedKeyRef.current === fingerprint) return;
    lastSavedKeyRef.current = fingerprint;

    useRoadmapStore.getState().setTodayQuests({
      id: todayKey,
      ...evaluated.nextDoc,
    });
    void saveDailyQuests(user.uid, evaluated.nextDoc).catch(() => {
      lastSavedKeyRef.current = null;
    });
  }, [evaluated, loading, todayKey, todayQuests, user]);

  const handleClaimChest = async () => {
    if (!user || !evaluated.allDone || evaluated.nextDoc.bonusChestClaimed || claiming) return;
    setClaiming(true);
    const nowIso = new Date().toISOString();
    const questXp = evaluated.nextDoc.quests.reduce((acc, q) => acc + q.xpReward, 0);
    const totalReward = questXp + BONUS_CHEST_XP;
    const currentWeekKey = getCurrentWeekKey(new Date());

    const baseRewards: RewardsProfileDoc = rewards ?? {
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
      bonusXp: baseRewards.bonusXp + totalReward,
      freezeTokens: baseRewards.freezeTokens,
      freezeWeekKey: baseRewards.freezeWeekKey || currentWeekKey,
      frozenDateKeys: baseRewards.frozenDateKeys,
      unlockedOutfits: baseRewards.unlockedOutfits,
      lastCelebratedLevel: baseRewards.lastCelebratedLevel,
      updatedAt: nowIso,
    };

    const nextQuestsDoc = {
      ...evaluated.nextDoc,
      bonusChestClaimed: true,
      updatedAt: nowIso,
    };

    try {
      await Promise.all([
        saveDailyQuests(user.uid, nextQuestsDoc),
        saveRewardsProfile(user.uid, nextRewards),
      ]);
      useRoadmapStore.getState().setTodayQuests({ id: todayKey, ...nextQuestsDoc });
      useRoadmapStore.getState().setRewards({ id: 'summary', ...nextRewards });

      playSfx('levelUp', true);
      triggerHaptic('milestone');
      triggerWeekConfetti();
      useGamificationFeedbackStore.getState().pushXpBurst(totalReward, 'Quest Chest');
      toast.success(`Daily Quests Chest opened! +${totalReward} XP ⚡`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to claim bonus chest.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <PaperCard
      tint="paper"
      hero
      padding="md"
      data-testid="daily-quests-card"
      className="h-full"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-nb-ink/70 bg-[var(--tint-yellow)] text-nb-ink">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-heading text-base font-bold text-nb-ink">Daily Quests</h3>
            <p className="font-mono text-[10.5px] text-nb-ink-2">
              {evaluated.completedCount}/3 complete · resets midnight
            </p>
            <span className="sr-only" aria-live="polite">
              {evaluated.completedCount} of 3 daily quests complete
            </span>
          </div>
        </div>

        {evaluated.allDone && !evaluated.nextDoc.bonusChestClaimed ? (
          <motion.div
            animate={isOff ? undefined : { scale: [1, 1.04, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <MarkerButton
              variant="highlighter"
              size="sm"
              disabled={claiming}
              onClick={() => void handleClaimChest()}
              data-testid="claim-quest-chest-btn"
            >
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              {claiming ? 'Opening...' : `Chest +${BONUS_CHEST_XP} XP`}
            </MarkerButton>
          </motion.div>
        ) : evaluated.nextDoc.bonusChestClaimed ? (
          <StickerBadge tone="sage">
            <Gift className="h-3 w-3" aria-hidden="true" />
            Claimed!
          </StickerBadge>
        ) : (
          <StickerBadge tone="yellow">
            <Gift className="h-3 w-3 text-nb-red" aria-hidden="true" />
            +{BONUS_CHEST_XP} XP
          </StickerBadge>
        )}
      </div>

      <div className="space-y-2.5">
        {evaluated.nextDoc.quests.map((q) => {
          const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
          return (
            <div
              key={q.id}
              data-testid={`quest-item-${q.kind}`}
              className={`rounded-[10px] border px-3 py-2 transition-colors ${
                q.completed
                  ? 'border-nb-sage bg-[var(--tint-sage)]'
                  : 'border-nb-line bg-nb-paper-2/60'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex min-w-0 items-center gap-2 text-nb-ink">
                  {q.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D4E2B] dark:text-[#BBF7D0]" aria-hidden="true" />
                  ) : (
                    <span className="h-3.5 w-3.5 shrink-0 rounded-[4px] border border-nb-ink/60 bg-nb-paper" aria-hidden="true" />
                  )}
                  <span className="truncate">{q.title}</span>
                </span>
                <span
                  className="shrink-0 font-mono text-[11px] tabular-nums text-nb-ink-2"
                  title={`Reward: +${q.xpReward} XP`}
                >
                  {q.progress}/{q.target}
                </span>
              </div>
              <InkProgressBar
                value={pct}
                color={q.completed ? 'var(--sage)' : 'var(--marker-red)'}
                className="h-1.5"
              />
            </div>
          );
        })}

        {/* Optional A2Z Quest row */}
        {!evaluated.nextDoc.quests.some((q) => q.kind === 'a2z') && (
          <div
            data-testid="quest-item-a2z-optional"
            className={`flex items-center justify-between gap-2 rounded-[10px] border border-dashed px-3 py-2 transition-colors ${
              a2zDoneToday >= 2
                ? 'border-nb-sage bg-[var(--tint-sage)]'
                : 'border-nb-border bg-nb-paper'
            }`}
          >
            <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-nb-ink">
              {a2zDoneToday >= 2 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D4E2B] dark:text-[#BBF7D0]" aria-hidden="true" />
              ) : (
                <span className="h-3.5 w-3.5 shrink-0 rounded-[4px] border border-nb-sky bg-[var(--tint-sky)]" aria-hidden="true" />
              )}
              <span className="truncate">Solve 2 A2Z problems</span>
            </span>
            <Link
              to="/roadmap/a2z"
              className="shrink-0 rounded-full border border-nb-sky/80 bg-[var(--tint-sky)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-nb-ink hover:opacity-90"
            >
              {Math.min(2, a2zDoneToday)}/2 · A2Z →
            </Link>
          </div>
        )}

        {/* Optional Daily Quiz Tick */}
        <div
          data-testid="quest-item-quiz"
          className={`flex items-center justify-between gap-2 rounded-[10px] border border-dashed px-3 py-2 transition-colors ${
            quizDoneToday
              ? 'border-nb-sage bg-[var(--tint-sage)]'
              : 'border-nb-border bg-nb-paper'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-nb-ink">
            {quizDoneToday ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D4E2B] dark:text-[#BBF7D0]" aria-hidden="true" />
            ) : (
              <span className="h-3.5 w-3.5 shrink-0 rounded-[4px] border border-nb-yellow bg-[var(--tint-yellow)]" aria-hidden="true" />
            )}
            <span className="truncate">Quiz done (Optional)</span>
          </span>
          {quizDoneToday ? (
            <span className="shrink-0 font-mono text-[10.5px] font-semibold text-[#1D4E2B] dark:text-[#BBF7D0]">
              1/1 · Done
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx('pop');
                openTopicQuiz();
              }}
              className="shrink-0 rounded-full border border-nb-yellow bg-[var(--tint-yellow)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-nb-ink hover:opacity-90"
            >
              Take Quiz →
            </button>
          )}
        </div>
      </div>
    </PaperCard>
  );
}
