import type {
  DailyQuestItem,
  DailyQuestsDoc,
  LeetCodeQuestionDoc,
  RoadmapTaskDoc,
  StudyLogDoc,
} from '@/types';
import { getTaskCompletedDateKey } from './studyStats';

export const BONUS_CHEST_XP = 75;

/**
 * Deterministically generate 3 tailored daily quests for a dateKey.
 */
export function generateDailyQuests(input: {
  dateKey: string;
  currentWeekId: string;
  tasks: RoadmapTaskDoc[];
  questions: LeetCodeQuestionDoc[];
}): Omit<DailyQuestsDoc, 'id'> {
  const pendingWeekTasks = input.tasks.filter(
    (t) => !t.done && t.weekId === input.currentWeekId
  ).length;
  const anyPendingTasks = input.tasks.filter((t) => !t.done).length;
  const taskTarget = Math.min(3, Math.max(1, pendingWeekTasks || anyPendingTasks || 3));

  const solvedCount = input.questions.filter((q) => q.status === 'Solved').length;
  const dsaTitle =
    solvedCount >= 20 ? 'Solve 1 Medium or Hard DSA problem' : 'Solve 1 DSA practice problem';

  const quests: DailyQuestItem[] = [
    {
      id: `${input.dateKey}-q1-tasks`,
      title: `Tick ${taskTarget} roadmap task${taskTarget > 1 ? 's' : ''}`,
      kind: 'tasks',
      target: taskTarget,
      progress: 0,
      xpReward: 40,
      completed: false,
    },
    {
      id: `${input.dateKey}-q2-dsa`,
      title: dsaTitle,
      kind: 'dsa',
      target: 1,
      progress: 0,
      xpReward: 45,
      completed: false,
    },
    {
      id: `${input.dateKey}-q3-minutes`,
      title: 'Study 60 focused minutes',
      kind: 'study_minutes',
      target: 60,
      progress: 0,
      xpReward: 50,
      completed: false,
    },
  ];

  return {
    dateKey: input.dateKey,
    quests,
    bonusChestClaimed: false,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Recompute real-time progress for today's 3 quests from completed tasks, solved DSA & logs.
 */
export function evaluateDailyQuestsProgress(
  docData: DailyQuestsDoc | Omit<DailyQuestsDoc, 'id'>,
  input: {
    dateKey: string;
    tasks: RoadmapTaskDoc[];
    questions: LeetCodeQuestionDoc[];
    logs: StudyLogDoc[];
  }
): { nextDoc: Omit<DailyQuestsDoc, 'id'>; changed: boolean; completedCount: number; allDone: boolean } {
  const tasksDoneToday = input.tasks.filter(
    (t) => t.done && getTaskCompletedDateKey(t.completedAt) === input.dateKey
  ).length;

  const dsaSolvedToday = input.questions.filter(
    (q) => q.status === 'Solved' && q.solvedAt === input.dateKey
  ).length;

  const todayLog = input.logs.find((l) => l.date === input.dateKey);
  const minutesToday = Math.round((todayLog?.hoursStudied ?? 0) * 60);

  let changed = false;
  const nextQuests: DailyQuestItem[] = docData.quests.map((q) => {
    const raw =
      q.kind === 'tasks'
        ? tasksDoneToday
        : q.kind === 'dsa'
          ? dsaSolvedToday
          : minutesToday;
    const progress = Math.min(q.target, Math.max(0, raw));
    const completed = progress >= q.target;
    if (progress !== q.progress || completed !== q.completed) {
      changed = true;
    }
    return {
      ...q,
      progress,
      completed,
    };
  });

  const completedCount = nextQuests.filter((q) => q.completed).length;
  const allDone = nextQuests.length > 0 && completedCount === nextQuests.length;

  return {
    changed,
    completedCount,
    allDone,
    nextDoc: {
      dateKey: docData.dateKey,
      quests: nextQuests,
      bonusChestClaimed: docData.bonusChestClaimed,
      updatedAt: changed ? new Date().toISOString() : docData.updatedAt,
    },
  };
}
