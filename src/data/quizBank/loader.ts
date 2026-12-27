// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PRTE4MMFY7
import type { QuizQuestion } from './types';

const TOPIC_MODULES = import.meta.glob<{ default: QuizQuestion[] }>('./topics/*.json');
const topicCache = new Map<string, QuizQuestion[]>();
const questionCache = new Map<string, QuizQuestion>();
const pendingTopicLoads = new Map<string, Promise<QuizQuestion[]>>();
let preloadPromise: Promise<void> | null = null;

export function getCachedQuizQuestionsForTopic(topicId: string): QuizQuestion[] {
  return topicCache.get(topicId) ?? [];
}

export function getCachedQuizQuestionById(id: string): QuizQuestion | undefined {
  return questionCache.get(id);
}

/** Test-only helper so unit tests can run sync selection over in-memory fixtures without importing them in production UI. */
export function seedQuizBankCache(byTopic: Record<string, QuizQuestion[]>): void {
  for (const [topicId, list] of Object.entries(byTopic)) {
    topicCache.set(topicId, list);
    for (const q of list) {
      questionCache.set(q.id, q);
    }
  }
}

export async function loadQuizQuestionsForTopic(topicId: string): Promise<QuizQuestion[]> {
  const cached = topicCache.get(topicId);
  if (cached) return cached;

  const inflight = pendingTopicLoads.get(topicId);
  if (inflight) return inflight;

  const loader = TOPIC_MODULES[`./topics/${topicId}.json`];
  if (!loader) return [];

  const promise = loader()
    .then((mod) => {
      const list = Array.isArray(mod.default) ? mod.default : [];
      topicCache.set(topicId, list);
      for (const q of list) {
        questionCache.set(q.id, q);
      }
      return list;
    })
    .finally(() => {
      pendingTopicLoads.delete(topicId);
    });

  pendingTopicLoads.set(topicId, promise);
  return promise;
}

/**
 * Warms all built-in offline bank topic chunks once TopicQuizModal opens while online,
 * ensuring every bank topic works seamlessly if connectivity drops mid-session.
 */
export function preloadAllQuizTopics(): Promise<void> {
  if (typeof navigator !== 'undefined') {
    if (navigator.onLine === false) return Promise.resolve();
    const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return Promise.resolve();
  }
  if (preloadPromise) return preloadPromise;

  const topicIds = Object.keys(TOPIC_MODULES)
    .map((key) => {
      const m = key.match(/\/topics\/([^/]+)\.json$/);
      return m?.[1] ?? '';
    })
    .filter(Boolean);

  preloadPromise = Promise.allSettled(topicIds.map((id) => loadQuizQuestionsForTopic(id)))
    .then(() => undefined)
    .catch(() => {
      preloadPromise = null;
    });

  return preloadPromise;
}

export async function loadQuizQuestionsByIds(ids: readonly string[]): Promise<QuizQuestion[]> {
  if (ids.length === 0) return [];
  const missingIds = ids.filter((id) => !questionCache.has(id));
  if (missingIds.length > 0) {
    const { QUESTION_ID_TO_TOPIC } = await import('./questionTopicMap');
    const topicIds = Array.from(
      new Set(
        missingIds
          .map((id) => QUESTION_ID_TO_TOPIC[id])
          .filter((topicId): topicId is string => Boolean(topicId))
      )
    );
    await Promise.all(topicIds.map((topicId) => loadQuizQuestionsForTopic(topicId)));
  }

  return ids
    .map((id) => questionCache.get(id))
    .filter((q): q is QuizQuestion => Boolean(q));
}
