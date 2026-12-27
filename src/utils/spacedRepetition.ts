// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZQ2DCW5OFU
import { addDays } from 'date-fns';
import type { LeetCodeQuestionDoc, RoadmapTaskDoc } from '@/types';
import { formatDateKey, parseLocalDate } from './progress';

export const REVISION_INTERVALS = [1, 3, 7, 14] as const;

/**
 * Return the next spaced repetition interval in days given the current interval and ease rating.
 */
export function computeNextRevisionSchedule(
  currentIntervalDays: number | undefined,
  rating: 'easy' | 'hard',
  fromDate: Date = new Date()
): { nextIntervalDays: number; nextDateKey: string } {
  if (rating === 'hard') {
    const nextIntervalDays = REVISION_INTERVALS[0];
    return {
      nextIntervalDays,
      nextDateKey: formatDateKey(addDays(fromDate, nextIntervalDays)),
    };
  }

  const current = currentIntervalDays ?? 0;
  const nextStep = REVISION_INTERVALS.find((days) => days > current) ?? REVISION_INTERVALS[3];
  return {
    nextIntervalDays: nextStep,
    nextDateKey: formatDateKey(addDays(fromDate, nextStep)),
  };
}

/**
 * Determine if an item is due for spaced revision on `todayKey` (yyyy-MM-dd).
 */
export function isQuestionDueForRevision(
  q: LeetCodeQuestionDoc,
  todayKey: string = formatDateKey(new Date())
): boolean {
  if (q.status === 'Revisit' || q.status === 'Stuck') {
    if (!q.revisitNextAt) return true;
    return q.revisitNextAt <= todayKey;
  }
  if (q.revisitNextAt && q.revisitNextAt <= todayKey) {
    return true;
  }
  return false;
}

export function isTaskDueForRevision(
  t: RoadmapTaskDoc,
  todayKey: string = formatDateKey(new Date())
): boolean {
  return Boolean(t.revisitNextAt && t.revisitNextAt <= todayKey);
}

export function getDueRevisions(input: {
  questions: LeetCodeQuestionDoc[];
  tasks: RoadmapTaskDoc[];
  todayKey?: string;
}): {
  dueQuestions: LeetCodeQuestionDoc[];
  dueTasks: RoadmapTaskDoc[];
} {
  const todayKey = input.todayKey ?? formatDateKey(new Date());
  const dueQuestions = input.questions
    .filter((q) => isQuestionDueForRevision(q, todayKey))
    .sort((a, b) => (a.revisitNextAt ?? a.solvedAt ?? '').localeCompare(b.revisitNextAt ?? b.solvedAt ?? ''));

  const dueTasks = input.tasks
    .filter((t) => isTaskDueForRevision(t, todayKey))
    .sort((a, b) => (a.revisitNextAt ?? '').localeCompare(b.revisitNextAt ?? ''));

  return { dueQuestions, dueTasks };
}

export function formatRevisionDateLabel(dateKey: string): string {
  const parsed = parseLocalDate(dateKey);
  return formatDateKey(parsed);
}
