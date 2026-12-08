import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { format } from 'date-fns';
import { useShallow } from 'zustand/react/shallow';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapSync } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type {
  LeetCodeQuestionDoc,
  MonthNumber,
  ProjectDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  WeekStatus,
} from '@/types';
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
  type DayActivity,
  type ProgressCounts,
} from '@/utils';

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
  const activityMap = buildActivityMap(input.tasks, input.questions, input.logs);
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
  useRoadmapSync();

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

  const startDate = profile?.startDate ?? format(new Date(), 'yyyy-MM-dd');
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
      }),
    [loading, startDate, dailyTargetHours, weeks, tasks, questions, projects, logs, frozenDateKeys]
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
