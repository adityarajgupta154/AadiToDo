// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-7EWD2P4XUP
import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '@/features/auth/useAuth';
import { useA2zStore, useA2zSyncEffect } from '@/features/a2z/a2zProgressStore';
import { useA2zCustomStore } from '@/features/a2z/a2zCustomStore';
import { useRoadmapSync } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { A2zCustomSectionDoc, A2zProgressSectionDoc } from '@/data/a2z/types';
import type {
  LeetCodeQuestionDoc,
  MonthNumber,
  ProjectDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  WeekStatus,
} from '@/types';
import { formatYmd } from '@/utils/dateYmd';
import {
  buildActivityMap,
  computeStreaks,
  computeWeeklyHoursSummary,
  type DayActivity,
} from '@/utils/studyStats';
import {
  computeDsaTargetProgress,
  computeMonthProgress,
  computeOverallProgress,
  computeProjectsByMonth,
  computeWeekProgress,
  computeWeekStatus,
  getCurrentWeekIndex,
  isRoadmapStarted,
  type ProgressCounts,
} from '@/utils/progress';

export interface RoadmapMetricsValue {
  loading: boolean;
  startDate: string;
  dailyTargetHours: number;
  started: boolean;
  currentWeekIndex: number;
  overall: ProgressCounts;
  tasksByWeek: Record<string, RoadmapTaskDoc[]>;
  weekProgress: Record<string, ProgressCounts>;
  weekStatus: Record<string, WeekStatus>;
  monthProgress: Record<MonthNumber, ProgressCounts>;
  dsaSolvedCount: number;
  dsaSummary: ReturnType<typeof computeDsaTargetProgress>;
  projectsByMonth: ReturnType<typeof computeProjectsByMonth>;
  activityMap: Map<string, DayActivity>;
  streaks: ReturnType<typeof computeStreaks>;
  hoursSummary: ReturnType<typeof computeWeeklyHoursSummary>;
}

let metricsComputeCount = 0;
export function getRoadmapMetricsComputeCount(): number {
  return metricsComputeCount;
}
export function resetRoadmapMetricsComputeCount(): void {
  metricsComputeCount = 0;
}

export function computeRoadmapMetricsValue(input: {
  loading: boolean;
  startDate: string;
  dailyTargetHours: number;
  weeks: RoadmapWeekDoc[];
  tasks: RoadmapTaskDoc[];
  questions: LeetCodeQuestionDoc[];
  projects: ProjectDoc[];
  logs: StudyLogDoc[];
  frozenDateKeys?: string[];
  a2zProgressBySection?: Record<string, A2zProgressSectionDoc | undefined>;
  a2zCustomBySection?: Record<string, A2zCustomSectionDoc | undefined>;
  now?: Date;
}): RoadmapMetricsValue {
  metricsComputeCount += 1;
  const today = input.now ?? new Date();
  const started = isRoadmapStarted(input.startDate, today);
  const currentWeekIndex = getCurrentWeekIndex(input.startDate, today);
  const overall = computeOverallProgress(input.tasks);

  const tasksByWeek: Record<string, RoadmapTaskDoc[]> = {};
  for (const t of input.tasks) {
    if (!tasksByWeek[t.weekId]) tasksByWeek[t.weekId] = [];
    tasksByWeek[t.weekId].push(t);
  }

  const weekProgress: Record<string, ProgressCounts> = {};
  const weekStatus: Record<string, WeekStatus> = {};
  for (const w of input.weeks) {
    const wTasks = tasksByWeek[w.id] ?? [];
    weekProgress[w.id] = computeWeekProgress(wTasks);
    weekStatus[w.id] = computeWeekStatus(w, wTasks, currentWeekIndex, today, started);
  }

  const monthProgress = {} as Record<MonthNumber, ProgressCounts>;
  for (const m of [1, 2, 3, 4, 5, 6] as MonthNumber[]) {
    monthProgress[m] = computeMonthProgress(input.weeks, input.tasks, m);
  }

  const dsaSummary = computeDsaTargetProgress(input.questions);
  const projectsByMonth = computeProjectsByMonth(input.projects);
  const activityMap = buildActivityMap(
    input.tasks,
    input.questions,
    input.logs,
    input.a2zProgressBySection,
    input.a2zCustomBySection
  );
  const streaks = computeStreaks(activityMap, today, input.frozenDateKeys ?? []);
  const hoursSummary = computeWeeklyHoursSummary(
    input.weeks,
    input.logs,
    currentWeekIndex,
    input.dailyTargetHours
  );

  return {
    loading: input.loading,
    startDate: input.startDate,
    dailyTargetHours: input.dailyTargetHours,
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
}

const RoadmapMetricsContext = createContext<RoadmapMetricsValue | null>(null);

export function useHasRoadmapMetricsProvider(): boolean {
  return useContext(RoadmapMetricsContext) !== null;
}

export function RoadmapMetricsProvider({ children }: { children: ReactNode }) {
  useA2zSyncEffect(600);
  useRoadmapSync();

  const [settledA2zProgress, setSettledA2zProgress] = useState(
    () => useA2zStore.getState().progressBySection
  );
  const a2zTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = useA2zStore.subscribe((state, prevState) => {
      if (state.progressBySection === prevState.progressBySection) return;
      if (a2zTimerRef.current !== null) {
        window.clearTimeout(a2zTimerRef.current);
      }
      const nextSnapshot = state.progressBySection;
      a2zTimerRef.current = window.setTimeout(() => {
        a2zTimerRef.current = null;
        startTransition(() => {
          setSettledA2zProgress(nextSnapshot);
        });
      }, 260);
    });

    return () => {
      unsub();
      if (a2zTimerRef.current !== null) {
        window.clearTimeout(a2zTimerRef.current);
        a2zTimerRef.current = null;
      }
    };
  }, []);

  const { profile } = useAuth();
  const { weeks, tasks, questions, projects, logs, frozenDateKeys, loading } = useRoadmapStore(
    useShallow((s) => ({
      weeks: s.weeks,
      tasks: s.tasks,
      questions: s.leetcode,
      projects: s.projects,
      logs: s.logs,
      frozenDateKeys: s.rewards?.frozenDateKeys,
      loading: s.loading,
    }))
  );

  const a2zCustomBySection = useA2zCustomStore((s) => s.customBySection);
  const startDate = profile?.startDate ?? formatYmd(new Date());
  const dailyTargetHours = profile?.dailyTargetHours ?? 3.5;

  const value = useMemo(
    () =>
      computeRoadmapMetricsValue({
        loading,
        startDate,
        dailyTargetHours,
        weeks,
        tasks,
        questions,
        projects,
        logs,
        frozenDateKeys,
        a2zProgressBySection: settledA2zProgress,
        a2zCustomBySection,
      }),
    [loading, startDate, dailyTargetHours, weeks, tasks, questions, projects, logs, frozenDateKeys, settledA2zProgress, a2zCustomBySection]
  );

  return <RoadmapMetricsContext.Provider value={value}>{children}</RoadmapMetricsContext.Provider>;
}

export function useRoadmapMetrics(): RoadmapMetricsValue {
  const ctx = useContext(RoadmapMetricsContext);
  if (!ctx) {
    throw new Error('useRoadmapMetrics must be used within RoadmapMetricsProvider.');
  }
  return ctx;
}
