// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6C2Z3CYKBJ
import { addDays, differenceInCalendarDays, subDays } from 'date-fns';
import { WEEKLY_TIMETABLE } from '@/data/roadmapMeta';
import type {
  LeetCodeQuestionDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
  TimetableEntry,
} from '@/types';
import { formatDateKey, parseLocalDate } from './progress';

export interface DayActivity {
  date: string;
  hoursStudied: number;
  tasksCompleted: number;
  dsaSolved: number;
  active: boolean;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface HeatmapCell {
  date: string;
  weekIndex: number;
  dayIndex: number;
  activity: DayActivity;
}

export function getTimetableForDate(dateOrKey: Date | string): TimetableEntry {
  const date = typeof dateOrKey === 'string' ? parseLocalDate(dateOrKey) : dateOrKey;
  const jsDay = date.getDay(); // 0=Sun..6=Sat
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return WEEKLY_TIMETABLE[idx];
}

export function getTaskCompletedDateKey(completedAt: string | null): string | null {
  if (!completedAt) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(completedAt)) return completedAt;
  const d = new Date(completedAt);
  if (Number.isNaN(d.getTime())) return null;
  return formatDateKey(d);
}

export function getCompletedTaskTitlesForDate(
  tasks: RoadmapTaskDoc[],
  dateKey: string
): string[] {
  return tasks
    .filter((t) => t.done && getTaskCompletedDateKey(t.completedAt) === dateKey)
    .map((t) => t.title);
}

function scoreToLevel(
  hours: number,
  tasksCount: number,
  dsaCount: number
): 0 | 1 | 2 | 3 | 4 {
  const active = hours > 0 || tasksCount > 0 || dsaCount > 0;
  if (!active) return 0;

  const score = hours + tasksCount * 0.6 + dsaCount * 0.7;
  if (score >= 4.5) return 4;
  if (score >= 3) return 3;
  if (score >= 1.5) return 2;
  return 1;
}

function parseA2zDoneDateKey(doneAt: unknown): string | null {
  if (!doneAt) return null;
  if (doneAt instanceof Date) {
    return Number.isNaN(doneAt.getTime()) ? null : formatDateKey(doneAt);
  }
  if (typeof doneAt === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(doneAt)) return doneAt;
    const d = new Date(doneAt);
    return Number.isNaN(d.getTime()) ? null : formatDateKey(d);
  }
  if (typeof doneAt === 'number') {
    const d = new Date(doneAt);
    return Number.isNaN(d.getTime()) ? null : formatDateKey(d);
  }
  if (typeof doneAt === 'object') {
    const maybe = doneAt as { toDate?: () => Date; seconds?: number };
    if (typeof maybe.toDate === 'function') {
      const d = maybe.toDate();
      return Number.isNaN(d.getTime()) ? null : formatDateKey(d);
    }
    if (typeof maybe.seconds === 'number') {
      const d = new Date(maybe.seconds * 1000);
      return Number.isNaN(d.getTime()) ? null : formatDateKey(d);
    }
  }
  return null;
}

export interface MinimalA2zProgressSectionMap {
  [sectionId: string]:
    | {
        items?: Record<
          string,
          { done?: boolean; doneAt?: unknown; loggedQuestionId?: string }
        >;
      }
    | undefined;
}

export interface MinimalA2zCustomSectionMap {
  [sectionId: string]:
    | {
        items?: Record<
          string,
          { done?: boolean; doneAt?: unknown; solvedOn?: string | null; status?: string; loggedQuestionId?: string | null }
        >;
      }
    | undefined;
}

export function buildActivityMap(
  tasks: RoadmapTaskDoc[],
  questions: LeetCodeQuestionDoc[],
  logs: StudyLogDoc[],
  a2zProgressBySection?: MinimalA2zProgressSectionMap,
  a2zCustomBySection?: MinimalA2zCustomSectionMap
): Map<string, DayActivity> {
  const hoursMap = new Map<string, number>();
  const tasksMap = new Map<string, number>();
  const dsaMap = new Map<string, number>();
  const allDates = new Set<string>();
  const solvedQuestionIds = new Set(
    questions.filter((q) => q.status === 'Solved').map((q) => q.id)
  );

  for (const log of logs) {
    if (log.hoursStudied > 0) {
      hoursMap.set(log.date, (hoursMap.get(log.date) ?? 0) + log.hoursStudied);
      allDates.add(log.date);
    }
  }

  for (const t of tasks) {
    if (!t.done) continue;
    const key = getTaskCompletedDateKey(t.completedAt);
    if (key) {
      tasksMap.set(key, (tasksMap.get(key) ?? 0) + 1);
      allDates.add(key);
    }
  }

  for (const q of questions) {
    if (q.status === 'Solved' && q.solvedAt) {
      dsaMap.set(q.solvedAt, (dsaMap.get(q.solvedAt) ?? 0) + 1);
      allDates.add(q.solvedAt);
    }
  }

  if (a2zProgressBySection) {
    for (const secDoc of Object.values(a2zProgressBySection)) {
      if (!secDoc?.items) continue;
      for (const entry of Object.values(secDoc.items)) {
        if (!entry?.done) continue;
        // Skip already-counted DSA tracker link so streaks/counts never double-count
        if (entry.loggedQuestionId && solvedQuestionIds.has(entry.loggedQuestionId)) {
          continue;
        }
        const key = parseA2zDoneDateKey(entry.doneAt);
        if (key) {
          dsaMap.set(key, (dsaMap.get(key) ?? 0) + 1);
          allDates.add(key);
        }
      }
    }
  }

  if (a2zCustomBySection) {
    for (const secDoc of Object.values(a2zCustomBySection)) {
      if (!secDoc?.items) continue;
      for (const entry of Object.values(secDoc.items)) {
        if (!entry?.done && entry?.status !== 'solved') continue;
        if (entry.loggedQuestionId && solvedQuestionIds.has(entry.loggedQuestionId)) {
          continue;
        }
        const key =
          (entry.solvedOn && /^\d{4}-\d{2}-\d{2}$/.test(entry.solvedOn)
            ? entry.solvedOn
            : null) ?? parseA2zDoneDateKey(entry.doneAt);
        if (key) {
          dsaMap.set(key, (dsaMap.get(key) ?? 0) + 1);
          allDates.add(key);
        }
      }
    }
  }

  const result = new Map<string, DayActivity>();
  for (const date of allDates) {
    const hoursStudied = hoursMap.get(date) ?? 0;
    const tasksCompleted = tasksMap.get(date) ?? 0;
    const dsaSolved = dsaMap.get(date) ?? 0;
    const level = scoreToLevel(hoursStudied, tasksCompleted, dsaSolved);
    result.set(date, {
      date,
      hoursStudied,
      tasksCompleted,
      dsaSolved,
      active: level > 0,
      level,
    });
  }

  return result;
}

export function computeStreaks(
  activityMap: Map<string, DayActivity>,
  today: Date = new Date(),
  frozenDateKeys: string[] = []
): { currentStreak: number; longestStreak: number; activeDaysCount: number } {
  const activeDates = Array.from(activityMap.values())
    .filter((d) => d.active)
    .map((d) => d.date)
    .sort();

  const activeSet = new Set(activeDates);
  const frozenSet = new Set(frozenDateKeys);

  // Longest streak (bridges across frozen days without inflating active count)
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < activeDates.length; i++) {
    if (i === 0) {
      run = 1;
    } else {
      const diff = differenceInCalendarDays(
        parseLocalDate(activeDates[i]),
        parseLocalDate(activeDates[i - 1])
      );
      if (diff === 1) {
        run += 1;
      } else if (diff > 1 && diff <= 4) {
        let bridged = true;
        const prevDate = parseLocalDate(activeDates[i - 1]);
        for (let step = 1; step < diff; step += 1) {
          if (!frozenSet.has(formatDateKey(addDays(prevDate, step)))) {
            bridged = false;
            break;
          }
        }
        run = bridged ? run + 1 : 1;
      } else {
        run = 1;
      }
    }
    if (run > longestStreak) longestStreak = run;
  }

  // Current streak (today if active/frozen, else yesterday if active/frozen so freeze protects a missed day)
  const todayKey = formatDateKey(today);
  const yesterdayKey = formatDateKey(subDays(today, 1));
  let cursor: Date | null = null;
  if (activeSet.has(todayKey) || frozenSet.has(todayKey)) {
    cursor = today;
  } else if (activeSet.has(yesterdayKey) || frozenSet.has(yesterdayKey)) {
    cursor = subDays(today, 1);
  }

  let currentStreak = 0;
  let guard = 0;
  while (cursor && guard < 400) {
    const key = formatDateKey(cursor);
    if (activeSet.has(key)) {
      currentStreak += 1;
    } else if (!frozenSet.has(key)) {
      break;
    }
    cursor = subDays(cursor, 1);
    guard += 1;
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysCount: activeDates.length,
  };
}

export function build24WeekHeatmap(
  userStartDate: string,
  activityMap: Map<string, DayActivity>
): HeatmapCell[][] {
  const base = parseLocalDate(userStartDate);
  const columns: HeatmapCell[][] = [];

  for (let w = 0; w < 24; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = formatDateKey(addDays(base, w * 7 + d));
      const activity = activityMap.get(dateStr) ?? {
        date: dateStr,
        hoursStudied: 0,
        tasksCompleted: 0,
        dsaSolved: 0,
        active: false,
        level: 0,
      };
      col.push({
        date: dateStr,
        weekIndex: w + 1,
        dayIndex: d + 1,
        activity,
      });
    }
    columns.push(col);
  }

  return columns;
}

export function computeWeeklyHoursSummary(
  weeks: RoadmapWeekDoc[],
  logs: StudyLogDoc[],
  currentWeekIndex: number,
  dailyTargetHours: number
): {
  totalHours: number;
  currentWeekHours: number;
  weeklyTargetHours: number;
  weeklyPercent: number;
  hoursByWeek: Array<{ weekId: string; index: number; hours: number; target: number }>;
} {
  const weeklyTargetHours = Math.round(dailyTargetHours * 7 * 10) / 10;
  const totalHours = logs.reduce((sum, l) => sum + (l.hoursStudied || 0), 0);

  const hoursByWeek = weeks.map((w) => {
    const hrs = logs
      .filter((l) => l.date >= w.startDate && l.date <= w.endDate)
      .reduce((sum, l) => sum + (l.hoursStudied || 0), 0);
    return {
      weekId: w.id,
      index: w.index,
      hours: Math.round(hrs * 10) / 10,
      target: weeklyTargetHours,
    };
  });

  const currentEntry = hoursByWeek.find((w) => w.index === currentWeekIndex);
  const currentWeekHours = currentEntry?.hours ?? 0;
  const weeklyPercent =
    weeklyTargetHours > 0
      ? Math.min(100, Math.round((currentWeekHours / weeklyTargetHours) * 100))
      : 0;

  return {
    totalHours: Math.round(totalHours * 10) / 10,
    currentWeekHours,
    weeklyTargetHours,
    weeklyPercent,
    hoursByWeek,
  };
}
