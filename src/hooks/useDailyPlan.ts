// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-K6Z3BFEH6Q
import { useCallback, useMemo } from 'react';
import { useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import {
  savePlannedHours,
  toggleTaskPlannedForDate,
  updateUserSettings,
} from '@/lib/firestoreService';
import { useLogs, useRoadmapMetrics, useTasks, useWeeks } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { computeDailyPlan } from '@/utils/dailyPlan';

export function useDailyPlan() {
  const { user, profile } = useAuth();
  const { weeks } = useWeeks();
  const { tasks } = useTasks();
  const { logs } = useLogs();
  const { startDate, activityMap, streaks } = useRoadmapMetrics();
  const toast = useToast();

  const plan = useMemo(
    () =>
      computeDailyPlan({
        displayName: profile?.displayName ?? user?.displayName ?? 'Builder',
        startDate,
        weeks,
        tasks,
        logs,
        activityMap,
        streaks,
      }),
    [profile?.displayName, user?.displayName, startDate, weeks, tasks, logs, activityMap, streaks]
  );

  const setPlannedHours = useCallback(
    async (nextHours: number) => {
      if (!user) return;
      const clamped = Math.min(16, Math.max(0.5, Math.round(nextHours * 2) / 2));
      const store = useRoadmapStore.getState();
      const prevLogs = store.logs;
      const existing = prevLogs.find((l) => l.date === plan.todayKey);

      const nextLogs = existing
        ? prevLogs.map((l) =>
            l.date === plan.todayKey ? { ...l, plannedHours: clamped } : l
          )
        : [
            {
              date: plan.todayKey,
              hoursStudied: 0,
              plannedHours: clamped,
              focusArea: plan.focus,
              topicsDone: [],
              note: '',
            },
            ...prevLogs,
          ];
      store.setLogs(nextLogs);

      try {
        await savePlannedHours(user.uid, plan.todayKey, clamped, plan.focus);
      } catch (err) {
        useRoadmapStore.getState().setLogs(prevLogs);
        toast.error(err instanceof Error ? err.message : 'Failed to save planned hours.');
      }
    },
    [user, plan.todayKey, plan.focus, toast]
  );

  const togglePinForToday = useCallback(
    async (taskId: string, currentlyPinned: boolean) => {
      if (!user) return;
      const nextDate = currentlyPinned ? null : plan.todayKey;
      const store = useRoadmapStore.getState();
      const prevTasks = store.tasks;

      store.setTasks(
        prevTasks.map((t) => (t.id === taskId ? { ...t, plannedForDate: nextDate } : t))
      );

      try {
        await toggleTaskPlannedForDate(user.uid, taskId, nextDate);
        toast.info(nextDate ? 'Pinned to Today’s Plan!' : 'Unpinned from today.');
      } catch (err) {
        useRoadmapStore.getState().setTasks(prevTasks);
        toast.error(err instanceof Error ? err.message : 'Failed to pin task.');
      }
    },
    [user, plan.todayKey, toast]
  );

  const markBriefingSeen = useCallback(
    async (disableAuto = false) => {
      if (!user) return;
      try {
        await updateUserSettings(user.uid, {
          lastBriefingDate: plan.todayKey,
          ...(disableAuto ? { showDailyBriefing: false } : {}),
        });
      } catch {
        // Non-blocking: UI already closes cleanly
      }
    },
    [user, plan.todayKey]
  );

  return {
    ...plan,
    setPlannedHours,
    togglePinForToday,
    markBriefingSeen,
  };
}
