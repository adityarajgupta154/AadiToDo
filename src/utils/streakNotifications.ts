import { differenceInCalendarDays, subDays } from 'date-fns';
import { SEED_MONTHS } from '@/data/roadmap';
import type {
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StreakNotificationSettings,
  StudyLogDoc,
} from '@/types';
import { formatDateKey, parseLocalDate, type ProgressCounts } from './progress';
import { getTaskCompletedDateKey, type DayActivity } from './studyStats';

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

export const DEFAULT_STREAK_NOTIFICATION_SETTINGS: StreakNotificationSettings = {
  enabled: true,
  playSound: true,
  showReport: true,
  warnAfterTime: '21:00',
  volume: 0.75,
  browserNotify: false,
  soundMode: 'shuffle_daily',
  selectedSoundId: 'cidabhi',
  snoozeDate: null,
  snoozedUntil: null,
};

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

export const STREAK_NOTIFICATION_CACHE_KEY = 'ai-roadmap-notification-settings';

export function parseNotificationSettings(raw: unknown): StreakNotificationSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const timeStr =
    typeof obj.warnAfterTime === 'string' && /^\d{1,2}:\d{2}$/.test(obj.warnAfterTime)
      ? obj.warnAfterTime
      : DEFAULT_STREAK_NOTIFICATION_SETTINGS.warnAfterTime;
  const volRaw = typeof obj.volume === 'number' ? obj.volume : DEFAULT_STREAK_NOTIFICATION_SETTINGS.volume;
  const volume = Math.min(1, Math.max(0, Number.isNaN(volRaw) ? 0.75 : volRaw));

  const soundMode =
    obj.soundMode === 'random' || obj.soundMode === 'fixed' || obj.soundMode === 'shuffle_daily'
      ? obj.soundMode
      : 'shuffle_daily';

  return {
    enabled: obj.enabled !== false,
    playSound: obj.playSound !== false,
    showReport: obj.showReport !== false,
    warnAfterTime: timeStr,
    volume,
    browserNotify: obj.browserNotify === true,
    soundMode,
    selectedSoundId:
      typeof obj.selectedSoundId === 'string' && obj.selectedSoundId.trim()
        ? obj.selectedSoundId
        : 'cidabhi',
    snoozeDate: typeof obj.snoozeDate === 'string' ? obj.snoozeDate : null,
    snoozedUntil: typeof obj.snoozedUntil === 'number' ? obj.snoozedUntil : null,
  };
}

export function loadCachedNotificationSettings(): StreakNotificationSettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(STREAK_NOTIFICATION_CACHE_KEY);
    if (!raw) return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
    return parseNotificationSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
}

export function saveCachedNotificationSettings(settings: StreakNotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STREAK_NOTIFICATION_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function isNotificationSnoozedToday(
  settings: StreakNotificationSettings,
  now: Date = new Date()
): boolean {
  const todayKey = formatDateKey(now);
  if (settings.snoozeDate !== todayKey) return false;
  if (typeof settings.snoozedUntil !== 'number') return false;
  return settings.snoozedUntil > now.getTime();
}
