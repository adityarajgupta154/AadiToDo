import { differenceInCalendarDays, format, getDayOfYear } from 'date-fns';
import {
  DAILY_TIMETABLE,
  HINGLISH_MOTIVATIONAL_LINES,
  WEEK_DSA_TOPICS,
  type DailyTimetableConfig,
} from '@/data/dailyBriefing';
import type { RoadmapTaskDoc, RoadmapWeekDoc, StudyLogDoc } from '@/types';
import { formatDateKey, getCurrentWeekIndex, parseLocalDate } from './progress';
import type { DayActivity } from './studyStats';

export type DailyEdgeState =
  | 'before-start'
  | 'after-end'
  | 'week-finished'
  | 'all-done'
  | 'active';

export interface OverdueTaskItem {
  task: RoadmapTaskDoc;
  weekIndex: number;
  weekEndDate: string;
}

export function getTimeOfDayGreeting(firstName: string, now: Date = new Date()): string {
  const hour = now.getHours();
  const name = firstName.trim() || 'Builder';
  if (hour >= 5 && hour < 12) return `Good morning ${name}! Aaj ka mission ready hai.`;
  if (hour >= 12 && hour < 17) return `Good afternoon ${name}! Aaj ka mission ready hai.`;
  if (hour >= 17 && hour < 22) return `Good evening ${name}! Aaj ka mission ready hai.`;
  return `Late night grind ${name}! Aaj ka mission ready hai.`;
}

export function getTodayTimetableConfig(now: Date = new Date()): DailyTimetableConfig {
  const jsDay = now.getDay(); // 0 = Sun, 1..6 = Mon..Sat
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return DAILY_TIMETABLE[idx];
}

export function getDailyMotivationalLine(now: Date = new Date()): string {
  const dayNum = getDayOfYear(now);
  return HINGLISH_MOTIVATIONAL_LINES[dayNum % HINGLISH_MOTIVATIONAL_LINES.length];
}

function scoreTaskForFocus(
  task: RoadmapTaskDoc,
  config: DailyTimetableConfig,
  todayKey: string
): number {
  if (task.plannedForDate === todayKey) return 1000 - task.order;
  if (task.done) return -1;

  const lowerTitle = task.title.toLowerCase();
  const keywordHits = config.keywords.reduce(
    (acc, kw) => (lowerTitle.includes(kw) ? acc + 1 : acc),
    0
  );
  const typeBonus = config.preferredTypes.includes(task.type) ? 10 : 0;
  return keywordHits * 25 + typeBonus + (100 - task.order) * 0.01;
}

export function selectTasksForToday(
  weekTasks: RoadmapTaskDoc[],
  config: DailyTimetableConfig,
  todayKey: string,
  limit = 5
): RoadmapTaskDoc[] {
  const candidates = weekTasks.filter(
    (t) => !t.done || t.plannedForDate === todayKey
  );
  return [...candidates]
    .sort(
      (a, b) =>
        scoreTaskForFocus(b, config, todayKey) - scoreTaskForFocus(a, config, todayKey)
    )
    .slice(0, limit);
}

export function computeDailyPlan({
  displayName,
  startDate,
  weeks,
  tasks,
  logs,
  activityMap,
  streaks,
  now = new Date(),
}: {
  displayName: string;
  startDate: string;
  weeks: RoadmapWeekDoc[];
  tasks: RoadmapTaskDoc[];
  logs: StudyLogDoc[];
  activityMap: Map<string, DayActivity>;
  streaks: { currentStreak: number; longestStreak: number };
  now?: Date;
}) {
  const todayKey = formatDateKey(now);
  const todayDateLabel = format(now, 'EEEE, d MMM yyyy');
  const firstName = displayName.split(/\s+/)[0] || 'Builder';
  const greeting = getTimeOfDayGreeting(firstName, now);
  const timetable = getTodayTimetableConfig(now);
  const motivationalLine = getDailyMotivationalLine(now);

  const daysUntilStart = differenceInCalendarDays(parseLocalDate(startDate), now);
  const currentWeekIndex = getCurrentWeekIndex(startDate, now);
  const currentWeekId = `w${currentWeekIndex}`;
  const currentWeek = weeks.find((w) => w.id === currentWeekId);
  const w24 = weeks.find((w) => w.index === 24);

  const todayLog = logs.find((l) => l.date === todayKey);
  const targetHours = todayLog?.plannedHours ?? timetable.hours;
  const hoursLoggedToday = todayLog?.hoursStudied ?? 0;

  const currentWeekTasks = tasks
    .filter((t) => t.weekId === currentWeekId)
    .sort((a, b) => a.order - b.order);

  const tasksForToday = selectTasksForToday(currentWeekTasks, timetable, todayKey, 5);

  const weekById = new Map(weeks.map((w) => [w.id, w]));
  const overdueTasks: OverdueTaskItem[] = [];
  if (daysUntilStart <= 0) {
    for (const t of tasks) {
      if (t.done) continue;
      const w = weekById.get(t.weekId);
      if (!w || w.index >= currentWeekIndex) continue;
      if (w.endDate < todayKey) {
        overdueTasks.push({
          task: t,
          weekIndex: w.index,
          weekEndDate: w.endDate,
        });
      }
    }
  }
  overdueTasks.sort(
    (a, b) => a.weekIndex - b.weekIndex || a.task.order - b.task.order
  );

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.done).length;
  const weekFinished =
    currentWeekTasks.length > 0 && currentWeekTasks.every((t) => t.done);

  let edgeState: DailyEdgeState = 'active';
  if (daysUntilStart > 0) {
    edgeState = 'before-start';
  } else if (totalTasks > 0 && doneTasks === totalTasks) {
    edgeState = 'all-done';
  } else if (w24 && todayKey > w24.endDate) {
    edgeState = 'after-end';
  } else if (weekFinished) {
    edgeState = 'week-finished';
  }

  const hasActivityToday = Boolean(activityMap.get(todayKey)?.active);

  return {
    greeting,
    todayKey,
    todayDateLabel,
    shortDay: timetable.shortDay,
    focus: timetable.focus,
    defaultTargetHours: timetable.hours,
    targetHours,
    hoursLoggedToday,
    currentWeekIndex,
    currentWeekId,
    currentWeek,
    tasksForToday,
    overdueTasks,
    dsaTopic: WEEK_DSA_TOPICS[currentWeekId] ?? 'Arrays & Patterns',
    streak: {
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      hasActivityToday,
    },
    motivationalLine,
    edgeState,
    daysUntilStart,
  };
}
