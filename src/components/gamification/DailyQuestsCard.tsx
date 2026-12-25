import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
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
    <div
      data-testid="daily-quests-card"
      className="toy-card rounded-2xl border-poster-border/80 bg-white p-4 dark:border-[#2E3B61] dark:bg-[#141B30]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#1F2430] bg-month-2 text-ink shadow-[0_2px_0_#1F2430]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-sm font-extrabold text-ink sm:text-base">
              Daily Quests
            </h3>
            <p className="text-[11px] font-semibold text-ink-muted">
              Resets at local midnight · {evaluated.completedCount}/3 complete
            </p>
            <span className="sr-only" aria-live="polite">
              {evaluated.completedCount} of 3 daily quests complete
            </span>
          </div>
        </div>

        {evaluated.allDone && !evaluated.nextDoc.bonusChestClaimed ? (
          <motion.div
            animate={isOff ? undefined : { scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 1.4 }}
          >
            <Button
              variant="gold"
              size="sm"
              disabled={claiming}
              onClick={() => void handleClaimChest()}
              data-testid="claim-quest-chest-btn"
            >
              <Gift className="h-3.5 w-3.5" />
              {claiming ? 'Opening...' : `Open Chest (+${BONUS_CHEST_XP} XP)`}
            </Button>
          </motion.div>
        ) : evaluated.nextDoc.bonusChestClaimed ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
            <Gift className="h-3.5 w-3.5" />
            Chest Claimed!
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-month-2-tint px-2.5 py-1 text-[11px] font-extrabold text-ink dark:bg-amber-500/20 dark:text-amber-200">
            <Gift className="h-3.5 w-3.5 text-brand-red" />
            Chest +{BONUS_CHEST_XP} XP
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {evaluated.nextDoc.quests.map((q) => {
          const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
          return (
            <div
              key={q.id}
              data-testid={`quest-item-${q.kind}`}
              className={`rounded-xl border px-3 py-2 transition ${
                q.completed
                  ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                  : 'border-poster-border/60 bg-poster-pink/40 dark:border-[#2E3B61] dark:bg-[#1B2440]/60'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="flex min-w-0 items-center gap-1.5 text-ink">
                  {q.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-red" />
                  )}
                  <span className="truncate">{q.title}</span>
                </span>
                <span className="shrink-0 tabular-nums text-[11px] text-ink-muted">
                  {q.progress}/{q.target} · +{q.xpReward} XP
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    q.completed ? 'bg-emerald-500' : 'bg-brand-red'
                  }`}
                />
              </div>
            </div>
          );
        })}

        {/* Optional A2Z Quest row (when primary #2 quest is DSA Tracker) */}
        {!evaluated.nextDoc.quests.some((q) => q.kind === 'a2z') && (
          <div
            data-testid="quest-item-a2z-optional"
            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
              a2zDoneToday >= 2
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                : 'border-dashed border-poster-border/80 bg-white/75 dark:border-[#2E3B61] dark:bg-[#1B2440]/45'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-ink">
              {a2zDoneToday >= 2 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#1F2430]/40 bg-sky-400" />
              )}
              <span className="truncate">Solve 2 A2Z problems</span>
            </span>
            <Link
              to="/roadmap/a2z"
              className="shrink-0 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-extrabold text-sky-900 hover:bg-sky-200 dark:bg-sky-950/70 dark:text-sky-200"
            >
              {Math.min(2, a2zDoneToday)}/2 · Open A2Z →
            </Link>
          </div>
        )}

        {/* Optional Daily Quiz Tick (non-blocking bonus quest) */}
        <div
          data-testid="quest-item-quiz"
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
            quizDoneToday
              ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/40 dark:bg-emerald-950/30'
              : 'border-dashed border-poster-border/80 bg-white/75 dark:border-[#2E3B61] dark:bg-[#1B2440]/45'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-extrabold text-ink">
            {quizDoneToday ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#1F2430]/40 bg-month-2" />
            )}
            <span className="truncate">Quiz done (Optional)</span>
          </span>
          {quizDoneToday ? (
            <span className="shrink-0 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
              1/1 · Bonus XP
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                playSfx('pop');
                openTopicQuiz();
              }}
              className="shrink-0 rounded-lg bg-month-2-tint px-2 py-0.5 text-[11px] font-extrabold text-ink hover:bg-month-2 dark:bg-amber-400/20 dark:text-amber-200"
            >
              Take Quiz →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
