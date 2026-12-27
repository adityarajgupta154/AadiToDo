// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-BSNGQZNUHZ
import type {
  DailyQuestItem,
  DailyQuestsDoc,
  LeetCodeQuestionDoc,
  RoadmapTaskDoc,
  StudyLogDoc,
} from '@/types';
import { formatDateKey } from './progress';
import {
  getTaskCompletedDateKey,
  type MinimalA2zCustomSectionMap,
  type MinimalA2zProgressSectionMap,
} from './studyStats';

export const BONUS_CHEST_XP = 75;

function parseDoneAtDateKey(doneAt: unknown): string | null {
  if (!doneAt) return null;
  if (doneAt instanceof Date) return Number.isNaN(doneAt.getTime()) ? null : formatDateKey(doneAt);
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

export function countA2zDoneOnDate(
  a2zProgressBySection: MinimalA2zProgressSectionMap | undefined,
  dateKey: string,
  a2zCustomBySection?: MinimalA2zCustomSectionMap,
  solvedQuestionIds?: Set<string>
): number {
  let count = 0;
  if (a2zProgressBySection) {
    for (const secDoc of Object.values(a2zProgressBySection)) {
      if (!secDoc?.items) continue;
      for (const entry of Object.values(secDoc.items)) {
        if (entry?.done && parseDoneAtDateKey(entry.doneAt) === dateKey) {
          count += 1;
        }
      }
    }
  }
  if (a2zCustomBySection) {
    for (const secDoc of Object.values(a2zCustomBySection)) {
      if (!secDoc?.items) continue;
      for (const entry of Object.values(secDoc.items)) {
        if (!entry?.done && entry?.status !== 'solved') continue;
        if (entry.loggedQuestionId && solvedQuestionIds?.has(entry.loggedQuestionId)) {
          continue;
        }
        const key =
          (entry.solvedOn && /^\d{4}-\d{2}-\d{2}$/.test(entry.solvedOn)
            ? entry.solvedOn
            : null) ?? parseDoneAtDateKey(entry.doneAt);
        if (key === dateKey) {
          count += 1;
        }
      }
    }
  }
  return count;
}

/**
 * Deterministically generate 3 tailored daily quests for a dateKey.
 */
export function generateDailyQuests(input: {
  dateKey: string;
  currentWeekId: string;
  tasks: RoadmapTaskDoc[];
  questions: LeetCodeQuestionDoc[];
  includeA2zQuest?: boolean;
}): Omit<DailyQuestsDoc, 'id'> {
  const pendingWeekTasks = input.tasks.filter(
    (t) => !t.done && t.weekId === input.currentWeekId
  ).length;
  const anyPendingTasks = input.tasks.filter((t) => !t.done).length;
  const taskTarget = Math.min(3, Math.max(1, pendingWeekTasks || anyPendingTasks || 3));

  const solvedCount = input.questions.filter((q) => q.status === 'Solved').length;
  const dsaTitle =
    solvedCount >= 20 ? 'Solve 1 Medium or Hard DSA problem' : 'Solve 1 DSA practice problem';

  const dayOfMonth = Number.parseInt(input.dateKey.slice(8, 10), 10) || 1;
  const useA2zSecondQuest = Boolean(input.includeA2zQuest && dayOfMonth % 2 === 1);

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
    useA2zSecondQuest
      ? {
          id: `${input.dateKey}-q2-a2z`,
          title: 'Solve 2 A2Z problems',
          kind: 'a2z',
          target: 2,
          progress: 0,
          xpReward: 45,
          completed: false,
        }
      : {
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
 * Recompute real-time progress for today's 3 quests from completed tasks, solved DSA, A2Z ticks & logs.
 */
export function evaluateDailyQuestsProgress(
  docData: DailyQuestsDoc | Omit<DailyQuestsDoc, 'id'>,
  input: {
    dateKey: string;
    tasks: RoadmapTaskDoc[];
    questions: LeetCodeQuestionDoc[];
    logs: StudyLogDoc[];
    a2zProgressBySection?: MinimalA2zProgressSectionMap;
    a2zCustomBySection?: MinimalA2zCustomSectionMap;
  }
): { nextDoc: Omit<DailyQuestsDoc, 'id'>; changed: boolean; completedCount: number; allDone: boolean } {
  const tasksDoneToday = input.tasks.filter(
    (t) => t.done && getTaskCompletedDateKey(t.completedAt) === input.dateKey
  ).length;

  const solvedQuestionIds = new Set(
    input.questions.filter((q) => q.status === 'Solved').map((q) => q.id)
  );

  const dsaSolvedToday = input.questions.filter(
    (q) => q.status === 'Solved' && q.solvedAt === input.dateKey
  ).length;

  const a2zDoneToday = countA2zDoneOnDate(
    input.a2zProgressBySection,
    input.dateKey,
    input.a2zCustomBySection,
    solvedQuestionIds
  );

  const todayLog = input.logs.find((l) => l.date === input.dateKey);
  const minutesToday = Math.round((todayLog?.hoursStudied ?? 0) * 60);

  let changed = false;
  const nextQuests: DailyQuestItem[] = docData.quests.map((q) => {
    const raw =
      q.kind === 'tasks'
        ? tasksDoneToday
        : q.kind === 'dsa'
          ? dsaSolvedToday
          : q.kind === 'a2z'
            ? Math.max(a2zDoneToday, dsaSolvedToday)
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
