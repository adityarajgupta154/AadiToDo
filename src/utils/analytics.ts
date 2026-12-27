// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CJR7OTPWUD
import { MONTH_THEMES, type MonthNumber } from '@/components/ui/monthThemes';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import type { LeetCodeQuestionDoc, RoadmapTaskDoc, RoadmapWeekDoc, StudyLogDoc } from '@/types';
import type { ProgressCounts } from './progress';
import { resolveTaskTrack, TRACK_META } from './taskTrack';

export interface WeeklyHoursPoint {
  week: string;
  hours: number;
  target: number;
}

export interface DsaTimelinePoint {
  date: string;
  solved: number;
  cumulative: number;
}

export interface DifficultySlice {
  name: 'Easy' | 'Medium' | 'Hard';
  value: number;
  color: string;
}

export interface WeakTopicPoint {
  tag: string;
  revisit: number;
  stuck: number;
  totalWeak: number;
}

export interface MonthCompletionPoint {
  month: string;
  label: string;
  percent: number;
  done: number;
  total: number;
  color: string;
}

export function buildWeeklyHoursSeries(
  weeks: RoadmapWeekDoc[],
  logs: StudyLogDoc[],
  currentWeekIndex: number,
  dailyTargetHours: number
): WeeklyHoursPoint[] {
  const weeklyTarget = Math.round(dailyTargetHours * 7 * 10) / 10;
  let maxActiveIdx = Math.max(4, currentWeekIndex);

  const perWeek = weeks.map((w) => {
    const hrs = logs
      .filter((l) => l.date >= w.startDate && l.date <= w.endDate)
      .reduce((sum, l) => sum + (l.hoursStudied || 0), 0);
    if (hrs > 0 && w.index > maxActiveIdx) {
      maxActiveIdx = w.index;
    }
    return {
      index: w.index,
      week: `W${w.index}`,
      hours: Math.round(hrs * 10) / 10,
      target: weeklyTarget,
    };
  });

  return perWeek
    .filter((item) => item.index <= maxActiveIdx)
    .map(({ week, hours, target }) => ({ week, hours, target }));
}

export function buildDsaOverTimeSeries(
  questions: LeetCodeQuestionDoc[]
): DsaTimelinePoint[] {
  const solved = questions
    .filter((q) => q.status === 'Solved' && Boolean(q.solvedAt))
    .sort((a, b) => a.solvedAt.localeCompare(b.solvedAt));

  const byDate = new Map<string, number>();
  for (const q of solved) {
    byDate.set(q.solvedAt, (byDate.get(q.solvedAt) ?? 0) + 1);
  }

  let running = 0;
  return Array.from(byDate.entries()).map(([date, count]) => {
    running += count;
    return {
      date: date.slice(5), // MM-DD for crisp axis labels
      solved: count,
      cumulative: running,
    };
  });
}

export function buildDifficultySplitSeries(
  questions: LeetCodeQuestionDoc[]
): DifficultySlice[] {
  const counts = { Easy: 0, Medium: 0, Hard: 0 };
  for (const q of questions) {
    counts[q.difficulty] = (counts[q.difficulty] ?? 0) + 1;
  }

  return (
    [
      { name: 'Easy', value: counts.Easy, color: '#34A853' },
      { name: 'Medium', value: counts.Medium, color: '#F5B301' },
      { name: 'Hard', value: counts.Hard, color: '#D7263D' },
    ] as DifficultySlice[]
  ).filter((s) => s.value > 0);
}

export function buildWeakTopicsSeries(
  questions: LeetCodeQuestionDoc[]
): WeakTopicPoint[] {
  const map = new Map<string, { revisit: number; stuck: number }>();

  for (const q of questions) {
    if (q.status !== 'Revisit' && q.status !== 'Stuck') continue;
    const tags = q.topicTags.length > 0 ? q.topicTags : ['General'];
    for (const tag of tags) {
      const entry = map.get(tag) ?? { revisit: 0, stuck: 0 };
      if (q.status === 'Revisit') entry.revisit += 1;
      if (q.status === 'Stuck') entry.stuck += 1;
      map.set(tag, entry);
    }
  }

  return Array.from(map.entries())
    .map(([tag, { revisit, stuck }]) => ({
      tag,
      revisit,
      stuck,
      totalWeak: revisit + stuck,
    }))
    .sort((a, b) => b.totalWeak - a.totalWeak || b.stuck - a.stuck)
    .slice(0, 8);
}

export interface TrackHoursPoint {
  track: string;
  label: string;
  plannedHours: number;
  completedHours: number;
  doneTasks: number;
  totalTasks: number;
}

export function buildTrackHoursSeries(tasks: RoadmapTaskDoc[]): TrackHoursPoint[] {
  const byTrack = new Map<
    string,
    { plannedMin: number; completedMin: number; doneTasks: number; totalTasks: number }
  >();
  for (const t of tasks) {
    const tr = resolveTaskTrack(t);
    const cur = byTrack.get(tr) ?? {
      plannedMin: 0,
      completedMin: 0,
      doneTasks: 0,
      totalTasks: 0,
    };
    cur.plannedMin += t.estMinutes || 0;
    const spentOrEst = t.timeSpentMin > 0 ? t.timeSpentMin : t.done ? t.estMinutes || 0 : 0;
    cur.completedMin += spentOrEst;
    cur.totalTasks += 1;
    if (t.done) cur.doneTasks += 1;
    byTrack.set(tr, cur);
  }

  return Array.from(byTrack.entries())
    .map(([tr, vals]) => ({
      track: tr,
      label: TRACK_META[tr as keyof typeof TRACK_META]?.label ?? tr,
      plannedHours: Math.round((vals.plannedMin / 60) * 10) / 10,
      completedHours: Math.round((vals.completedMin / 60) * 10) / 10,
      doneTasks: vals.doneTasks,
      totalTasks: vals.totalTasks,
    }))
    .sort((a, b) => b.plannedHours - a.plannedHours);
}

export function buildMonthCompletionSeries(
  monthProgress: Record<MonthNumber, ProgressCounts>
): MonthCompletionPoint[] {
  return SEED_MONTHS.map((m) => {
    const prog = monthProgress[m.month] ?? { done: 0, total: 0, percent: 0 };
    return {
      month: `M${m.month}`,
      label: `${m.title}: ${m.theme}`,
      percent: prog.percent,
      done: prog.done,
      total: prog.total,
      color: MONTH_THEMES[m.month].accentHex,
    };
  });
}
