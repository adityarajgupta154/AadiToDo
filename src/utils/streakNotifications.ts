// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WEQS7ZJLAL
import { differenceInCalendarDays, subDays } from 'date-fns';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import type {
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StreakNotificationSettings,
  StudyLogDoc,
} from '@/types';
import {
  DEFAULT_STREAK_NOTIFICATION_SETTINGS,
  STREAK_NOTIFICATION_CACHE_KEY,
  loadCachedNotificationSettings,
  parseNotificationSettings,
  saveCachedNotificationSettings,
} from './notificationSettingsStorage';
import { formatDateKey, parseLocalDate, type ProgressCounts } from './progress';
import { getTaskCompletedDateKey, type DayActivity } from './studyStats';

export {
  DEFAULT_STREAK_NOTIFICATION_SETTINGS,
  STREAK_NOTIFICATION_CACHE_KEY,
  loadCachedNotificationSettings,
  parseNotificationSettings,
  saveCachedNotificationSettings,
};

export type StreakStatusKind = 'safe' | 'at_risk' | 'broken' | 'none';

export interface StreakStatusReport {
  status: StreakStatusKind;
  liveStatus: StreakStatusKind;
  isSimulated: boolean;
  currentStreak: number;
  previousStreak: number;
  longestStreak: number;
  activeToday: boolean;
  pastWarningTime: boolean;
  tasksDoneToday: number;
  pendingTasksToday: RoadmapTaskDoc[];
  currentWeekIndex: number;
  weekProgressPercent: number;
  weekProgressDone: number;
  weekProgressTotal: number;
  dsaSolved: number;
  dsaTarget: number;
  hoursToday: number;
  dailyTargetHours: number;
}

// Default settings constants moved to `./notificationSettingsStorage`

/**
 * Parses HH:mm string safely and checks if `now` in local time has reached/passed that time today.
 */
export function isPastLocalWarningTime(warnAfterTime: string, now: Date = new Date()): boolean {
  const match = /^(\d{1,2}):(\d{2})$/.exec((warnAfterTime ?? '21:00').trim());
  const hour = match ? Math.min(23, Math.max(0, Number(match[1]))) : 21;
  const minute = match ? Math.min(59, Math.max(0, Number(match[2]))) : 0;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hour * 60 + minute;
  return currentMinutes >= targetMinutes;
}

/**
 * Computes the length of the most recent consecutive active-day streak strictly before `beforeDate`.
 */
function computePreviousStreakBeforeToday(
  activityMap: Map<string, DayActivity>,
  today: Date
): number {
  const activeDates = Array.from(activityMap.values())
    .filter((d) => d.active)
    .map((d) => d.date)
    .sort();

  const todayKey = formatDateKey(today);
  const priorDates = activeDates.filter((d) => d < todayKey);
  if (priorDates.length === 0) return 0;

  const activeSet = new Set(priorDates);
  let cursor = parseLocalDate(priorDates[priorDates.length - 1]);
  let run = 0;
  while (activeSet.has(formatDateKey(cursor))) {
    run += 1;
    cursor = subDays(cursor, 1);
  }
  return run;
}

export interface GetStreakStatusInput {
  activityMap: Map<string, DayActivity>;
  streaks: { currentStreak: number; longestStreak: number; activeDaysCount: number };
  tasks: RoadmapTaskDoc[];
  weeks: RoadmapWeekDoc[];
  tasksByWeek: Record<string, RoadmapTaskDoc[]>;
  weekProgress: Record<string, ProgressCounts>;
  currentWeekIndex: number;
  dsaSolvedCount: number;
  logs: StudyLogDoc[];
  dailyTargetHours: number;
  warnAfterTime: string;
  now?: Date;
  simulatedStatus?: StreakStatusKind | null;
}

export function getStreakStatus({
  activityMap,
  streaks,
  tasks,
  weeks,
  tasksByWeek,
  weekProgress,
  currentWeekIndex,
  dsaSolvedCount,
  logs,
  dailyTargetHours,
  warnAfterTime,
  now = new Date(),
  simulatedStatus = null,
}: GetStreakStatusInput): StreakStatusReport {
  const todayKey = formatDateKey(now);
  const yesterdayKey = formatDateKey(subDays(now, 1));

  const activeToday = Boolean(activityMap.get(todayKey)?.active);
  const activeYesterday = Boolean(activityMap.get(yesterdayKey)?.active);
  const pastWarningTime = isPastLocalWarningTime(warnAfterTime, now);

  const priorRun = computePreviousStreakBeforeToday(activityMap, now);
  const previousStreak = priorRun;

  let liveStatus: StreakStatusKind = 'none';
  if (activeToday) {
    liveStatus = 'safe';
  } else if (streaks.currentStreak > 0 && pastWarningTime) {
    liveStatus = 'at_risk';
  } else if (!activeYesterday && streaks.currentStreak === 0 && previousStreak > 0) {
    // Only consider broken if the user actually had a prior streak before yesterday
    const latestPriorDate = Array.from(activityMap.values())
      .filter((d) => d.active && d.date < todayKey)
      .map((d) => d.date)
      .sort()
      .pop();
    const gapDays = latestPriorDate
      ? differenceInCalendarDays(now, parseLocalDate(latestPriorDate))
      : 999;
    liveStatus = gapDays >= 2 ? 'broken' : 'none';
  }

  const status = simulatedStatus ?? liveStatus;
  const isSimulated = simulatedStatus !== null;

  // Adjust display counts cleanly if user simulates at_risk or broken on a 0-streak dev account
  const effectiveCurrentStreak =
    simulatedStatus === 'at_risk' && streaks.currentStreak === 0
      ? Math.max(3, streaks.longestStreak)
      : simulatedStatus === 'broken'
        ? 0
        : streaks.currentStreak;
  const effectivePreviousStreak =
    simulatedStatus === 'broken' && previousStreak === 0
      ? Math.max(5, streaks.longestStreak, streaks.currentStreak)
      : previousStreak;

  const tasksDoneToday = tasks.filter(
    (t) => t.done && getTaskCompletedDateKey(t.completedAt) === todayKey
  ).length;

  const currentWeek = weeks.find((w) => w.index === currentWeekIndex);
  const currentWeekId = currentWeek?.id ?? `w${currentWeekIndex}`;
  const currentWeekTasks = tasksByWeek[currentWeekId] ?? [];
  const pendingTasksToday = currentWeekTasks.filter((t) => !t.done);

  const wProg = weekProgress[currentWeekId] ?? { done: 0, total: 0, percent: 0 };

  // Next active cumulative DSA milestone based on current month
  const currentMonth = currentWeek?.month ?? Math.min(6, Math.max(1, Math.ceil(currentWeekIndex / 4)));
  const monthTarget =
    SEED_MONTHS.find((m) => m.month >= currentMonth && typeof m.dsaTargetCumulative === 'number')
      ?.dsaTargetCumulative ?? 120;

  const todayLog = logs.find((l) => l.date === todayKey);
  const hoursToday = Math.round((todayLog?.hoursStudied ?? 0) * 10) / 10;
  const targetHours =
    typeof todayLog?.plannedHours === 'number' && todayLog.plannedHours > 0
      ? todayLog.plannedHours
      : dailyTargetHours;

  return {
    status,
    liveStatus,
    isSimulated,
    currentStreak: effectiveCurrentStreak,
    previousStreak: effectivePreviousStreak,
    longestStreak: Math.max(streaks.longestStreak, effectiveCurrentStreak, effectivePreviousStreak),
    activeToday,
    pastWarningTime,
    tasksDoneToday,
    pendingTasksToday,
    currentWeekIndex,
    weekProgressPercent: wProg.percent,
    weekProgressDone: wProg.done,
    weekProgressTotal: wProg.total,
    dsaSolved: dsaSolvedCount,
    dsaTarget: monthTarget,
    hoursToday,
    dailyTargetHours: targetHours,
  };
}

export function getStreakMessage(report: StreakStatusReport): {
  title: string;
  body: string;
} {
  switch (report.status) {
    case 'at_risk':
      return {
        title: `Streak At Risk · ${report.currentStreak}d`,
        body: `Bhai, teri ${report.currentStreak} din ki streak tut rahi hai! Aaj abhi tak kuch nahi kiya. Wapas aa!`,
      };
    case 'broken':
      return {
        title: 'Streak Broken',
        body: `Streak tut gayi bhai! ${report.previousStreak} din ki streak khatam. Aaj se nayi shuruaat kar.`,
      };
    case 'safe':
      return {
        title: `Streak Safe · ${report.currentStreak}d`,
        body: `Mast chal raha hai! ${report.currentStreak} din ki streak zinda hai.`,
      };
    default:
      return {
        title: 'Start Your Streak',
        body: 'Aaj ek task complete karo, DSA question solve karo, ya study hours log karo!',
      };
  }
}

// Storage helpers re-exported from `./notificationSettingsStorage` above

export function isNotificationSnoozedToday(
  settings: StreakNotificationSettings,
  now: Date = new Date()
): boolean {
  const todayKey = formatDateKey(now);
  if (settings.snoozeDate !== todayKey) return false;
  if (typeof settings.snoozedUntil !== 'number') return false;
  return settings.snoozedUntil > now.getTime();
}
