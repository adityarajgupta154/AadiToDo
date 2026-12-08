import { useCallback, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { useShallow } from 'zustand/react/shallow';
import { useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { playPraiseSound } from '@/lib/audio';
import {
  deriveProjectStatus,
  markWeekComplete,
  saveStudyLog,
  seedUserRoadmapIfEmpty,
  subscribeLeetCode,
  subscribeLogs,
  subscribeProjects,
  subscribeResources,
  subscribeTasks,
  subscribeWeeks,
  toggleTaskDone,
  updateProjectMilestones,
  updateRoadmapTask,
} from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { MonthNumber, ProjectDoc, RoadmapTaskDoc, StudyLogDoc, WeekStatus } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import {
  buildActivityMap,
  computeDsaTargetProgress,
  computeMonthProgress,
  computeOverallProgress,
  computeProjectsByMonth,
  computeStreaks,
  computeWeeklyHoursSummary,
  computeWeekProgress,
  computeWeekStatus,
  getCurrentWeekIndex,
  isRoadmapStarted,
  triggerMonthConfetti,
  triggerWeekConfetti,
  type ProgressCounts,
} from '@/utils';
import { loadCachedNotificationSettings } from '@/utils/streakNotifications';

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

    const unsubs = [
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
      subscribeResources(
        uid,
        (items) => !cancelled && useRoadmapStore.getState().setResources(items),
        handleErr
      ),
    ];

    return () => {
      cancelled = true;
      unsubs.forEach((unsub) => unsub());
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

export function useResources() {
  return useRoadmapStore(
    useShallow((s) => ({
      resources: s.resources,
      loading: s.loading,
      error: s.error,
    }))
  );
}

export function useRoadmapMetrics() {
  const { profile } = useAuth();
  const { weeks, tasks, questions, projects, logs, loading } = useRoadmapStore(
    useShallow((s) => ({
      weeks: s.weeks,
      tasks: s.tasks,
      questions: s.leetcode,
      projects: s.projects,
      logs: s.logs,
      loading: s.loading,
    }))
  );

  const startDate = profile?.startDate ?? format(new Date(), 'yyyy-MM-dd');
  const dailyTargetHours = profile?.dailyTargetHours ?? 3.5;

  return useMemo(() => {
    const today = new Date();
    const started = isRoadmapStarted(startDate, today);
    const currentWeekIndex = getCurrentWeekIndex(startDate, today);
    const overall = computeOverallProgress(tasks);

    const tasksByWeek: Record<string, RoadmapTaskDoc[]> = {};
    for (const t of tasks) {
      if (!tasksByWeek[t.weekId]) tasksByWeek[t.weekId] = [];
      tasksByWeek[t.weekId].push(t);
    }

    const weekProgress: Record<string, ProgressCounts> = {};
    const weekStatus: Record<string, WeekStatus> = {};
    for (const w of weeks) {
      const wTasks = tasksByWeek[w.id] ?? [];
      weekProgress[w.id] = computeWeekProgress(wTasks);
      weekStatus[w.id] = computeWeekStatus(w, wTasks, currentWeekIndex, today, started);
    }

    const monthProgress = {} as Record<MonthNumber, ProgressCounts>;
    for (const m of [1, 2, 3, 4, 5, 6] as MonthNumber[]) {
      monthProgress[m] = computeMonthProgress(weeks, tasks, m);
    }

    const dsaSummary = computeDsaTargetProgress(questions);
    const projectsByMonth = computeProjectsByMonth(projects);
    const activityMap = buildActivityMap(tasks, questions, logs);
    const streaks = computeStreaks(activityMap, today);
    const hoursSummary = computeWeeklyHoursSummary(
      weeks,
      logs,
      currentWeekIndex,
      dailyTargetHours
    );

    return {
      loading,
      startDate,
      dailyTargetHours,
      started,
      currentWeekIndex,
      overall,
      tasksByWeek,
      weekProgress,
      weekStatus,
      monthProgress,
      dsaSolvedCount: dsaSummary.totalSolved,
      dsaSummary,
      projectsByMonth,
      activityMap,
      streaks,
      hoursSummary,
    };
  }, [loading, startDate, dailyTargetHours, weeks, tasks, questions, projects, logs]);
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
        toast.success(`Study log saved for ${log.date}!`);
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

export function useToggleTask() {
  const { user } = useAuth();
  const toast = useToast();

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
          if (notif.playSound) {
            void playPraiseSound(notif.volume);
          }
          if (!monthCompleted && !weekCompleted) {
            toast.success('Shabas beta! Notification task complete!');
          }
        }

        if (monthCompleted && targetMonth) {
          triggerMonthConfetti();
          triggerHaptic('milestone');
          toast.success(`Month ${targetMonth} 100% complete! Incredible milestone!`);
          const notif = loadCachedNotificationSettings();
          if (notif.playSound) void playPraiseSound(notif.volume);
        } else if (weekCompleted) {
          triggerWeekConfetti();
          triggerHaptic('milestone');
          toast.success(`${targetTask.weekId.toUpperCase()} 100% complete!`);
          const notif = loadCachedNotificationSettings();
          if (notif.playSound) void playPraiseSound(notif.volume);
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
          'title' | 'type' | 'estMinutes' | 'resourceLink' | 'notes' | 'timeSpentMin'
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
