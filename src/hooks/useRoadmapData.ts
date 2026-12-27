// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-FGOJZK5M4I
import { useCallback, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useToast } from '@/components/ui/Toast';
import { TOAST_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';
import { playPraiseSound, playTaskCompleteSound, preloadTaskCompleteSound } from '@/lib/audio';
import {
  deriveProjectStatus,
  getCachedAiQuiz,
  markWeekComplete,
  recordCompletedQuizBatch,
  reorderWeekTasks,
  rescheduleQuizTopicRevision,
  saveAppPreferences,
  saveCachedAiQuiz,
  saveStudyLog,
  seedUserRoadmapIfEmpty,
  submitQuizQuestionReport,
  subscribeAppPreferences,
  subscribeBadges,
  subscribeLeetCode,
  subscribeLogs,
  subscribeProjects,
  subscribeQuizAttempts,
  subscribeQuizStats,
  subscribeQuizUsage,
  subscribeRecentFocusSessions,
  subscribeResources,
  subscribeRewardsSummary,
  subscribeTasks,
  subscribeTodayQuests,
  subscribeWeeks,
  toggleTaskDone,
  updateProjectMilestones,
  updateRoadmapTask,
} from '@/lib/firestoreService';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type {
  ProjectDoc,
  QuizAttemptDoc,
  QuizCacheDoc,
  QuizReportDoc,
  QuizTopicStatsDoc,
  RewardsProfileDoc,
  RoadmapTaskDoc,
  SoundAndThemePreferencesDoc,
  StudyLogDoc,
} from '@/types';
import { getCurrentWeekKey } from '@/utils/gamification';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateKey } from '@/utils/progress';
import {
  triggerFireworksCelebration,
  triggerMonthConfetti,
  triggerWeekConfetti,
} from '@/utils/confetti';
import { loadCachedNotificationSettings } from '@/utils/streakNotifications';

export { useRoadmapMetrics } from '@/contexts/RoadmapMetricsContext';

let activeRoadmapListenerCount = 0;
export function getActiveRoadmapListenerCount(): number {
  return activeRoadmapListenerCount;
}

export function useRoadmapSync() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const profileReady = Boolean(profile);

  useEffect(() => {
    const store = useRoadmapStore.getState();

    if (!user) {
      store.reset();
      return;
    }
    if (!profile) return;

    let cancelled = false;
    const uid = user.uid;
    const startDate = profile.startDate;

    store.setSyncedUid(uid);
    store.setLoading(true);
    store.setError(null);

    let weeksReady = false;
    let tasksReady = false;
    const markReady = () => {
      if (weeksReady && tasksReady && !cancelled) {
        useRoadmapStore.getState().setLoading(false);
      }
    };

    const handleErr = (err: Error) => {
      if (cancelled) return;
      const s = useRoadmapStore.getState();
      s.setError(err.message);
      s.setLoading(false);
      toast.error(`Sync error: ${err.message}`);
    };

    store.setSeeding(true);
    seedUserRoadmapIfEmpty(uid, startDate)
      .then((didSeed) => {
        if (!cancelled && didSeed) {
          toast.success('24-week roadmap initialized!');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to seed roadmap.';
          useRoadmapStore.getState().setError(msg);
          toast.error(msg);
        }
      })
      .finally(() => {
        if (!cancelled) useRoadmapStore.getState().setSeeding(false);
      });

    const todayKey = formatDateKey(new Date());

    const coreUnsubs = [
      subscribeWeeks(
        uid,
        (items) => {
          if (cancelled) return;
          useRoadmapStore.getState().setWeeks(items);
          weeksReady = true;
          markReady();
        },
        handleErr
      ),
      subscribeTasks(
        uid,
        (items) => {
          if (cancelled) return;
          useRoadmapStore.getState().setTasks(items);
          tasksReady = true;
          markReady();
        },
        handleErr
      ),
      subscribeLeetCode(
        uid,
        (items) => !cancelled && useRoadmapStore.getState().setLeetcode(items),
        handleErr
      ),
      subscribeProjects(
        uid,
        (items) => !cancelled && useRoadmapStore.getState().setProjects(items),
        handleErr
      ),
      subscribeLogs(
        uid,
        (items) => !cancelled && useRoadmapStore.getState().setLogs(items),
        handleErr
      ),
      subscribeTodayQuests(
        uid,
        todayKey,
        (docData) => !cancelled && useRoadmapStore.getState().setTodayQuests(docData),
        handleErr
      ),
      subscribeRewardsSummary(
        uid,
        (docData) => !cancelled && useRoadmapStore.getState().setRewards(docData),
        handleErr
      ),
      subscribeAppPreferences(
        uid,
        (prefs) => {
          if (!cancelled && prefs) {
            useRoadmapStore.getState().setPreferences(prefs);
          }
        },
        handleErr
      ),
    ];

    const secondaryUnsubs: Array<() => void> = [];
    activeRoadmapListenerCount += coreUnsubs.length;

    // Defer secondary listeners until after initial dashboard paint to cut mount work
    const secondaryTimer = window.setTimeout(() => {
      if (cancelled) return;
      const attached = [
        subscribeResources(
          uid,
          (items) => !cancelled && useRoadmapStore.getState().setResources(items),
          handleErr
        ),
        subscribeBadges(
          uid,
          (items) => !cancelled && useRoadmapStore.getState().setBadges(items),
          handleErr
        ),
        subscribeRecentFocusSessions(
          uid,
          (items) => !cancelled && useRoadmapStore.getState().setFocusSessions(items),
          handleErr
        ),
        subscribeQuizAttempts(
          uid,
          (attempts) => !cancelled && useRoadmapStore.getState().setQuizAttempts(attempts),
          handleErr
        ),
        subscribeQuizStats(
          uid,
          (stats) => !cancelled && useRoadmapStore.getState().setQuizStats(stats),
          handleErr
        ),
        subscribeQuizUsage(
          uid,
          (usage) => !cancelled && useRoadmapStore.getState().setQuizUsage(usage),
          handleErr
        ),
      ];
      secondaryUnsubs.push(...attached);
      activeRoadmapListenerCount += attached.length;
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(secondaryTimer);
      const total = coreUnsubs.length + secondaryUnsubs.length;
      activeRoadmapListenerCount = Math.max(0, activeRoadmapListenerCount - total);
      coreUnsubs.forEach((unsub) => unsub());
      secondaryUnsubs.forEach((unsub) => unsub());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, profileReady]);
}

export function useWeeks() {
  return useRoadmapStore(
    useShallow((s) => ({
      weeks: s.weeks,
      loading: s.loading,
      seeding: s.seeding,
      error: s.error,
    }))
  );
}

export function useTasks() {
  return useRoadmapStore(
    useShallow((s) => ({
      tasks: s.tasks,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useLeetCode() {
  return useRoadmapStore(
    useShallow((s) => ({
      questions: s.leetcode,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useProjects() {
  return useRoadmapStore(
    useShallow((s) => ({
      projects: s.projects,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useLogs() {
  return useRoadmapStore(
    useShallow((s) => ({
      logs: s.logs,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useBadges() {
  return useRoadmapStore(
    useShallow((s) => ({
      badges: s.badges,
      badgesReady: s.badgesReady,
      recentlyUnlockedBadgeIds: s.recentlyUnlockedBadgeIds,
    }))
  );
}

export function useResources() {
  return useRoadmapStore(
    useShallow((s) => ({
      resources: s.resources,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useTodayQuests() {
  return useRoadmapStore((s) => s.todayQuests);
}

export function useRewards() {
  return useRoadmapStore((s) => s.rewards);
}

export function useFocusSessions() {
  return useRoadmapStore((s) => s.focusSessions);
}

export function useQuizAttempts() {
  return useRoadmapStore((s) => s.quizAttempts);
}

export function useQuizStats() {
  return useRoadmapStore((s) => s.quizStats);
}

export function useQuizUsage() {
  return useRoadmapStore((s) => s.quizUsage);
}

export function useAiQuizStorage() {
  const { user } = useAuth();
  const toast = useToast();

  const readCache = useCallback(
    async (cacheKey: string): Promise<QuizCacheDoc | null> => {
      if (!user) return null;
      try {
        return await getCachedAiQuiz(user.uid, cacheKey);
      } catch {
        return null;
      }
    },
    [user]
  );

  const writeCache = useCallback(
    async (docData: QuizCacheDoc): Promise<void> => {
      if (!user) return;
      try {
        await saveCachedAiQuiz(user.uid, docData);
      } catch {
        // Non-fatal cache write failure
      }
    },
    [user]
  );

  const reportQuestion = useCallback(
    async (input: Omit<QuizReportDoc, 'id' | 'createdAt'>): Promise<boolean> => {
      if (!user) {
        toast.info('Sign in to report a question.');
        return false;
      }
      try {
        await submitQuizQuestionReport(user.uid, input);
        toast.success('Thanks! Question reported for review.');
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not send report.');
        return false;
      }
    },
    [toast, user]
  );

  return { readCache, writeCache, reportQuestion };
}

export function useRecordCompletedQuiz() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (params: {
      attempt: Omit<QuizAttemptDoc, 'id'>;
      nextTopicStats: QuizTopicStatsDoc;
    }): Promise<string | null> => {
      const store = useRoadmapStore.getState();
      const todayKey = formatDateKey(new Date());
      const countForStreak = store.preferences.quizCountsForStreak !== false;
      const existingTodayLog = store.logs.find((l) => l.date === todayKey) ?? null;
      const nowIso = new Date().toISOString();
      const currentWeekKey = getCurrentWeekKey(new Date());

      const baseRewards: RewardsProfileDoc = store.rewards ?? {
        id: 'summary',
        bonusXp: 0,
        freezeTokens: 1,
        freezeWeekKey: currentWeekKey,
        frozenDateKeys: [],
        unlockedOutfits: ['classic'],
        lastCelebratedLevel: 1,
        updatedAt: nowIso,
      };

      const nextRewards: Omit<RewardsProfileDoc, 'id'> = {
        bonusXp: baseRewards.bonusXp + params.attempt.xpEarned,
        freezeTokens: baseRewards.freezeTokens,
        freezeWeekKey: baseRewards.freezeWeekKey || currentWeekKey,
        frozenDateKeys: baseRewards.frozenDateKeys,
        unlockedOutfits: baseRewards.unlockedOutfits,
        lastCelebratedLevel: baseRewards.lastCelebratedLevel,
        updatedAt: nowIso,
      };

      if (!user) return null;

      try {
        const id = await recordCompletedQuizBatch(user.uid, {
          attempt: { ...params.attempt, countedForStreak: countForStreak },
          nextTopicStats: params.nextTopicStats,
          dateKey: todayKey,
          countForStreak,
          existingTodayLog,
          nextRewards: params.attempt.xpEarned > 0 ? nextRewards : null,
        });
        return id;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save quiz attempt.');
        return null;
      }
    },
    [toast, user]
  );
}

export function useRescheduleQuizRevision() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (
      topicId: string,
      patch: {
        wrongQuestionIds: string[];
        revisitNextAt: string | null;
        revisitIntervalDays: number | null;
      }
    ) => {
      if (!user) return;
      try {
        await rescheduleQuizTopicRevision(user.uid, topicId, patch);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update revision schedule.');
      }
    },
    [toast, user]
  );
}

export function useAppPreferences() {
  const { user } = useAuth();
  const toast = useToast();
  const preferences = useRoadmapStore((s) => s.preferences);

  const updatePreferences = useCallback(
    async (patch: Partial<SoundAndThemePreferencesDoc>) => {
      const prev = useRoadmapStore.getState().preferences;
      useRoadmapStore.getState().setPreferences(patch);
      if (!user) return;
      try {
        await saveAppPreferences(user.uid, patch);
      } catch (err) {
        useRoadmapStore.getState().setPreferences(prev);
        toast.error(err instanceof Error ? err.message : 'Failed to save preferences.');
      }
    },
    [user, toast]
  );

  return { preferences, updatePreferences };
}

export function useReorderTasks() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (weekId: string, orderedTaskIds: string[]) => {
      if (!user || orderedTaskIds.length === 0) return;
      const store = useRoadmapStore.getState();
      const prevTasks = store.tasks;
      const orderMap = new Map(orderedTaskIds.map((id, idx) => [id, idx + 1]));

      const updatedTasks = prevTasks
        .map((t) => (t.weekId === weekId && orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t))
        .sort((a, b) => {
          const wA = Number(a.weekId.replace('w', '')) || 0;
          const wB = Number(b.weekId.replace('w', '')) || 0;
          return wA !== wB ? wA - wB : a.order - b.order;
        });

      store.setTasks(updatedTasks);
      try {
        await reorderWeekTasks(user.uid, orderedTaskIds);
      } catch (err) {
        useRoadmapStore.getState().setTasks(prevTasks);
        toast.error(err instanceof Error ? err.message : 'Failed to reorder tasks.');
      }
    },
    [user, toast]
  );
}

export function useSaveStudyLog() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (log: StudyLogDoc) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const prevLogs = store.logs;
      const exists = prevLogs.some((l) => l.date === log.date);
      const nextLogs = exists
        ? prevLogs.map((l) => (l.date === log.date ? log : l))
        : [log, ...prevLogs].sort((a, b) => b.date.localeCompare(a.date));

      store.setLogs(nextLogs);

      try {
        await saveStudyLog(user.uid, log);
        if (!exists) {
          useGamificationFeedbackStore.getState().pushXpBurst(15, 'Streak Extended! 🔥');
        } else {
          useGamificationFeedbackStore.getState().pushXpBurst(10, 'XP');
        }
        toast.success(TOAST_COPY.logSaved);
      } catch (err) {
        useRoadmapStore.getState().setLogs(prevLogs);
        toast.error(err instanceof Error ? err.message : 'Failed to save study log.');
        throw err;
      }
    },
    [user, toast]
  );
}

export function useToggleProjectMilestone() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (project: ProjectDoc, milestoneId: string, nextDone: boolean) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const prevProjects = store.projects;

      const updatedMilestones = project.milestones.map((m) =>
        m.id === milestoneId ? { ...m, done: nextDone } : m
      );
      const nextStatus = deriveProjectStatus(updatedMilestones, project.status);

      store.setProjects(
        prevProjects.map((p) =>
          p.id === project.id
            ? { ...p, milestones: updatedMilestones, status: nextStatus }
            : p
        )
      );

      try {
        await updateProjectMilestones(user.uid, project.id, updatedMilestones, nextStatus);
      } catch (err) {
        useRoadmapStore.getState().setProjects(prevProjects);
        toast.error(err instanceof Error ? err.message : 'Failed to update milestone.');
      }
    },
    [user, toast]
  );
}

function playConfiguredTaskCompleteAudio(): boolean {
  const prefs = useRoadmapStore.getState().preferences;
  if (prefs?.soundPackEnabled === false) return false;
  const rawVol =
    typeof prefs?.soundPackVolume === 'number' && Number.isFinite(prefs.soundPackVolume)
      ? prefs.soundPackVolume
      : 0.75;
  if (rawVol <= 0.01) return false;
  void playTaskCompleteSound(Math.min(1, Math.max(0.1, rawVol)));
  return true;
}

export function useToggleTask() {
  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    preloadTaskCompleteSound();
  }, []);

  return useCallback(
    async (taskId: string, nextDone: boolean) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const prevTasks = store.tasks;
      const targetTask = prevTasks.find((t) => t.id === taskId);
      const nextCompletedAt = nextDone ? new Date().toISOString() : null;

      const updatedTasks = prevTasks.map((t) =>
        t.id === taskId ? { ...t, done: nextDone, completedAt: nextCompletedAt } : t
      );
      store.setTasks(updatedTasks);

      if (nextDone && targetTask) {
        const playedTaskAudio = playConfiguredTaskCompleteAudio();
        useGamificationFeedbackStore.getState().pushXpBurst(25, 'XP');
        const weekTasks = updatedTasks.filter((t) => t.weekId === targetTask.weekId);
        const weekCompleted = weekTasks.length > 0 && weekTasks.every((t) => t.done);
        const targetWeek = store.weeks.find((w) => w.id === targetTask.weekId);
        const targetMonth = targetWeek?.month;

        let monthCompleted = false;
        if (targetMonth && weekCompleted) {
          const monthWeekIds = new Set(
            store.weeks.filter((w) => w.month === targetMonth).map((w) => w.id)
          );
          const monthTasks = updatedTasks.filter((t) => monthWeekIds.has(t.weekId));
          monthCompleted = monthTasks.length > 0 && monthTasks.every((t) => t.done);
        }

        const wasPraisePending = store.pendingStreakTaskPraise;
        const wasSimUrgent =
          store.simulatedStreakStatus === 'at_risk' ||
          store.simulatedStreakStatus === 'broken';

        if (wasPraisePending || wasSimUrgent) {
          store.setPendingStreakTaskPraise(false);
          if (wasSimUrgent) {
            store.setSimulatedStreakStatus('safe');
          }
          const notif = loadCachedNotificationSettings();
          if (!playedTaskAudio && notif.playSound) {
            void playPraiseSound(notif.volume);
          }
          if (!monthCompleted && !weekCompleted) {
            toast.success(TOAST_COPY.taskDone);
          }
        }

        if (monthCompleted && targetMonth) {
          triggerFireworksCelebration();
          useGamificationFeedbackStore
            .getState()
            .showCelebration(
              `Month ${targetMonth} 100% Complete!`,
              'Ekdum hero move — next month ready hai! 🏆'
            );
          triggerHaptic('milestone');
          toast.success(`Month ${targetMonth} 100% complete! Shabash hero! 🏆`);
          const notif = loadCachedNotificationSettings();
          if (!playedTaskAudio && notif.playSound) void playPraiseSound(notif.volume);
        } else if (weekCompleted) {
          triggerWeekConfetti();
          triggerHaptic('milestone');
          toast.success(TOAST_COPY.weekComplete);
          const notif = loadCachedNotificationSettings();
          if (!playedTaskAudio && notif.playSound) void playPraiseSound(notif.volume);
        } else {
          triggerHaptic('complete');
        }
      }

      try {
        await toggleTaskDone(user.uid, taskId, nextDone);
      } catch (err) {
        useRoadmapStore.getState().setTasks(prevTasks);
        toast.error(err instanceof Error ? err.message : 'Failed to update task.');
      }
    },
    [user, toast]
  );
}

export function useUpdateTaskDetails() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (
      taskId: string,
      patch: Partial<
        Pick<
          RoadmapTaskDoc,
          | 'title'
          | 'type'
          | 'estMinutes'
          | 'resourceLink'
          | 'notes'
          | 'timeSpentMin'
          | 'plannedForDate'
          | 'revisitNextAt'
          | 'revisitIntervalDays'
        >
      >
    ) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const prevTasks = store.tasks;

      store.setTasks(prevTasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
      try {
        await updateRoadmapTask(user.uid, taskId, patch);
      } catch (err) {
        useRoadmapStore.getState().setTasks(prevTasks);
        toast.error(err instanceof Error ? err.message : 'Failed to save task details.');
        throw err;
      }
    },
    [user, toast]
  );
}

export function useMarkWeekComplete() {
  const { user } = useAuth();
  const toast = useToast();

  return useCallback(
    async (weekId: string, pendingTaskIds: string[]) => {
      if (!user) return;
      const store = useRoadmapStore.getState();
      const prevTasks = store.tasks;
      const prevWeeks = store.weeks;
      const nowIso = new Date().toISOString();
      const pendingSet = new Set(pendingTaskIds);

      const updatedTasks = prevTasks.map((t) =>
        pendingSet.has(t.id) ? { ...t, done: true, completedAt: nowIso } : t
      );
      store.setTasks(updatedTasks);
      store.setWeeks(
        prevWeeks.map((w) => (w.id === weekId ? { ...w, status: 'Done' } : w))
      );

      const targetWeek = prevWeeks.find((w) => w.id === weekId);
      const targetMonth = targetWeek?.month;
      let monthCompleted = false;
      if (targetMonth) {
        const monthWeekIds = new Set(
          prevWeeks.filter((w) => w.month === targetMonth).map((w) => w.id)
        );
        const monthTasks = updatedTasks.filter((t) => monthWeekIds.has(t.weekId));
        monthCompleted = monthTasks.length > 0 && monthTasks.every((t) => t.done);
      }

      if (pendingTaskIds.length > 0) {
        playConfiguredTaskCompleteAudio();
      }
      if (monthCompleted) {
        triggerMonthConfetti();
      } else {
        triggerWeekConfetti();
      }

      try {
        await markWeekComplete(user.uid, weekId, pendingTaskIds);
        toast.success(
          monthCompleted && targetMonth
            ? `Month ${targetMonth} 100% complete!`
            : `${weekId.toUpperCase()} marked complete!`
        );
      } catch (err) {
        useRoadmapStore.getState().setTasks(prevTasks);
        useRoadmapStore.getState().setWeeks(prevWeeks);
        toast.error(err instanceof Error ? err.message : 'Failed to complete week.');
      }
    },
    [user, toast]
  );
}
