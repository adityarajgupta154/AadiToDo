// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2AJWHHNOOB
import { addDays, differenceInCalendarDays, isValid, parseISO } from 'date-fns';
import { formatYmd } from './dateYmd';
import type {
  LeetCodeQuestionDoc,
  MonthNumber,
  ProjectDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  WeekStatus,
} from '@/types';

export const TOTAL_WEEKS = 24;

export interface ProgressCounts {
  done: number;
  total: number;
  percent: number;
}

function toPercent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((done / total) * 100);
}

export function parseLocalDate(dateStr: string): Date {
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : new Date();
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateKey(date: Date): string {
  return formatYmd(date);
}

export function formatShortDateRange(startIso: string, endIso: string): string {
  const s = parseISO(startIso);
  const e = parseISO(endIso);
  if (!isValid(s) || !isValid(e)) return `${startIso} → ${endIso}`;
  return `${s.getDate()} ${SHORT_MONTHS[s.getMonth()]} → ${e.getDate()} ${SHORT_MONTHS[e.getMonth()]}`;
}

export function computeWeekDates(
  userStartDate: string,
  weekIndex: number
): { startDate: string; endDate: string } {
  const base = parseLocalDate(userStartDate);
  const start = addDays(base, (weekIndex - 1) * 7);
  const end = addDays(start, 6);
  return {
    startDate: formatDateKey(start),
    endDate: formatDateKey(end),
  };
}

export function isRoadmapStarted(
  userStartDate: string,
  today: Date = new Date()
): boolean {
  return differenceInCalendarDays(today, parseLocalDate(userStartDate)) >= 0;
}

export function getCurrentWeekIndex(
  userStartDate: string,
  today: Date = new Date()
): number {
  const diffDays = differenceInCalendarDays(today, parseLocalDate(userStartDate));
  const rawWeek = Math.floor(diffDays / 7) + 1;
  return Math.min(TOTAL_WEEKS, Math.max(1, rawWeek));
}

export function computeWeekProgress(tasks: RoadmapTaskDoc[]): ProgressCounts {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  return { done, total, percent: toPercent(done, total) };
}

export function computeWeekStatus(
  week: Pick<RoadmapWeekDoc, 'index' | 'endDate'>,
  weekTasks: RoadmapTaskDoc[],
  currentWeekIndex: number,
  today: Date = new Date(),
  started = true
): WeekStatus {
  const { done, total } = computeWeekProgress(weekTasks);
  if (total > 0 && done === total) return 'Done';

  const todayKey = formatDateKey(today);
  if (todayKey > week.endDate && done < total) return 'Late';

  if ((started && week.index === currentWeekIndex) || done > 0) {
    return 'In Progress';
  }

  return 'Upcoming';
}

export function computeMonthProgress(
  weeks: RoadmapWeekDoc[],
  tasks: RoadmapTaskDoc[],
  month: MonthNumber
): ProgressCounts {
  const weekIds = new Set(weeks.filter((w) => w.month === month).map((w) => w.id));
  const monthTasks = tasks.filter((t) => weekIds.has(t.weekId));
  return computeWeekProgress(monthTasks);
}

export function computeOverallProgress(tasks: RoadmapTaskDoc[]): ProgressCounts {
  return computeWeekProgress(tasks);
}

export interface DsaMilestoneTarget {
  month: MonthNumber;
  label: string;
  targetMin: number;
  targetMax: number;
  solved: number;
  percent: number;
}

export const DSA_MILESTONE_TARGETS: Array<{
  month: MonthNumber;
  label: string;
  targetMin: number;
  targetMax: number;
}> = [
  { month: 1, label: 'Month 1 (25–30 Qs)', targetMin: 25, targetMax: 30 },
  { month: 2, label: 'Month 2 Cum. (50–65 Qs)', targetMin: 50, targetMax: 65 },
  { month: 4, label: 'Month 4 Cum. (120+ Qs)', targetMin: 120, targetMax: 120 },
];

export function computeDsaTargetProgress(questions: LeetCodeQuestionDoc[]): {
  totalSolved: number;
  revisitCount: number;
  stuckCount: number;
  milestones: DsaMilestoneTarget[];
} {
  const totalSolved = questions.filter((q) => q.status === 'Solved').length;
  const revisitCount = questions.filter((q) => q.status === 'Revisit').length;
  const stuckCount = questions.filter((q) => q.status === 'Stuck').length;

  const milestones = DSA_MILESTONE_TARGETS.map((m) => ({
    ...m,
    solved: totalSolved,
    percent: Math.min(100, toPercent(totalSolved, m.targetMax)),
  }));

  return { totalSolved, revisitCount, stuckCount, milestones };
}

export function computeProjectProgress(
  project: Pick<ProjectDoc, 'milestones' | 'status'>
): ProgressCounts {
  const total = project.milestones.length;
  if (total === 0) {
    return {
      done: project.status === 'Done' ? 1 : 0,
      total: 1,
      percent: project.status === 'Done' ? 100 : 0,
    };
  }
  const done = project.milestones.filter((m) => m.done).length;
  return { done, total, percent: toPercent(done, total) };
}

export function computeProjectsByMonth(
  projects: ProjectDoc[]
): Record<MonthNumber, { done: number; total: number }> {
  const result = {
    1: { done: 0, total: 0 },
    2: { done: 0, total: 0 },
    3: { done: 0, total: 0 },
    4: { done: 0, total: 0 },
    5: { done: 0, total: 0 },
    6: { done: 0, total: 0 },
  } as Record<MonthNumber, { done: number; total: number }>;

  for (const p of projects) {
    const entry = result[p.month];
    if (!entry) continue;
    entry.total += 1;
    if (p.status === 'Done') entry.done += 1;
  }
  return result;
}

export function getDeadlineCountdown(
  startDate: string,
  endDate: string,
  allDone: boolean,
  today: Date = new Date()
): { label: string; tone: 'success' | 'danger' | 'warning' | 'info' | 'default' } {
  if (allDone) return { label: 'Completed', tone: 'success' };

  const startDiff = differenceInCalendarDays(parseLocalDate(startDate), today);
  if (startDiff > 0) {
    return {
      label: `Starts in ${startDiff} day${startDiff === 1 ? '' : 's'}`,
      tone: 'default',
    };
  }

  const endDiff = differenceInCalendarDays(parseLocalDate(endDate), today);
  if (endDiff < 0) {
    const overdue = Math.abs(endDiff);
    return {
      label: `${overdue} day${overdue === 1 ? '' : 's'} overdue`,
      tone: 'danger',
    };
  }
  if (endDiff === 0) return { label: 'Due today', tone: 'warning' };
  return {
    label: `${endDiff} day${endDiff === 1 ? '' : 's'} left`,
    tone: endDiff <= 2 ? 'warning' : 'info',
  };
}
