// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2OCLSE4FKZ
import {
  LEETCODE_PROBLEMS,
  PRACTICE_TOPICS,
  type CuratedProblem,
  type ProblemDifficulty,
  type TopicMeta,
} from '@/data/leetcodeProblems';
import type { LeetCodeQuestionDoc } from '@/types';

const RECENT_KEY = 'ai-roadmap-recent-practice-topics';

function fuzzySubsequenceScore(query: string, target: string): number {
  let qi = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (query[qi] === target[ti]) qi += 1;
  }
  return qi === query.length ? 10 : 0;
}

export function matchTopicSuggestions(rawQuery: string): TopicMeta[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return PRACTICE_TOPICS;

  const scored = PRACTICE_TOPICS.map((t) => {
    const nameLower = t.name.toLowerCase();
    let score: number;

    if (nameLower === q || t.aliases.includes(q)) score = 100;
    else if (nameLower.startsWith(q)) score = 80;
    else if (t.aliases.some((a) => a.startsWith(q))) score = 70;
    else if (nameLower.includes(q)) score = 50;
    else if (t.aliases.some((a) => a.includes(q))) score = 40;
    else score = fuzzySubsequenceScore(q, nameLower);

    return { topic: t, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.topic.name.localeCompare(b.topic.name));

  return scored.map((s) => s.topic);
}

export function resolveExactTopic(rawQuery: string): TopicMeta | null {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return null;
  return (
    PRACTICE_TOPICS.find(
      (t) =>
        t.name.toLowerCase() === q ||
        t.leetcodeSlug === q ||
        t.aliases.includes(q)
    ) ?? null
  );
}

export function findTrackedMatch(
  problem: CuratedProblem,
  questions: LeetCodeQuestionDoc[]
): LeetCodeQuestionDoc | undefined {
  const slugFragment = `/problems/${problem.slug}`;
  const lowerTitle = problem.title.trim().toLowerCase();

  return questions.find(
    (q) =>
      (q.link && q.link.toLowerCase().includes(slugFragment)) ||
      (typeof q.number === 'number' && q.number === problem.number) ||
      q.title.trim().toLowerCase() === lowerTitle
  );
}

const SLUG_TO_TOPICS = new Map(LEETCODE_PROBLEMS.map((p) => [p.slug, p.topics]));
const NUM_TO_TOPICS = new Map(LEETCODE_PROBLEMS.map((p) => [p.number, p.topics]));

function questionMatchesTopic(q: LeetCodeQuestionDoc, topicName: string): boolean {
  const lower = topicName.toLowerCase();
  if (q.topicTags.some((t) => t.toLowerCase() === lower)) return true;

  if (q.link) {
    const m = q.link.toLowerCase().match(/\/problems\/([^/?#]+)/);
    if (m) {
      const dsTopics = SLUG_TO_TOPICS.get(m[1]);
      if (dsTopics?.some((t) => t.toLowerCase() === lower)) return true;
    }
  }
  if (typeof q.number === 'number') {
    const dsTopics = NUM_TO_TOPICS.get(q.number);
    if (dsTopics?.some((t) => t.toLowerCase() === lower)) return true;
  }
  return false;
}

export function computeTopicSolvedStats(
  topicName: string,
  questions: LeetCodeQuestionDoc[]
): { easy: number; medium: number; hard: number; total: number } {
  const counts = { easy: 0, medium: 0, hard: 0, total: 0 };
  for (const q of questions) {
    if (q.status !== 'Solved') continue;
    if (!questionMatchesTopic(q, topicName)) continue;
    if (q.difficulty === 'Easy') counts.easy += 1;
    else if (q.difficulty === 'Medium') counts.medium += 1;
    else if (q.difficulty === 'Hard') counts.hard += 1;
    counts.total += 1;
  }
  return counts;
}

export function getProblemsForTopic(topicName: string): {
  Easy: CuratedProblem[];
  Medium: CuratedProblem[];
  Hard: CuratedProblem[];
} {
  const lower = topicName.toLowerCase();
  const matched = LEETCODE_PROBLEMS.filter((p) =>
    p.topics.some((t) => t.toLowerCase() === lower)
  );
  return {
    Easy: matched.filter((p) => p.difficulty === 'Easy'),
    Medium: matched.filter((p) => p.difficulty === 'Medium'),
    Hard: matched.filter((p) => p.difficulty === 'Hard'),
  };
}

export function pickProblemForMe(
  topicName: string,
  questions: LeetCodeQuestionDoc[]
): { problem: CuratedProblem; reason: string } | null {
  const buckets = getProblemsForTopic(topicName);
  const all = [...buckets.Easy, ...buckets.Medium, ...buckets.Hard];
  if (all.length === 0) return null;

  const stats = computeTopicSolvedStats(topicName, questions);
  const order: ProblemDifficulty[] =
    stats.easy <= stats.medium && stats.easy <= stats.hard
      ? ['Easy', 'Medium', 'Hard']
      : stats.medium <= stats.hard
        ? ['Medium', 'Easy', 'Hard']
        : ['Hard', 'Medium', 'Easy'];

  for (const diff of order) {
    const unsolved = buckets[diff].find((p) => {
      const tracked = findTrackedMatch(p, questions);
      return !tracked || tracked.status !== 'Solved';
    });
    if (unsolved) {
      return {
        problem: unsolved,
        reason: `Weakest tier in ${topicName}: ${diff} (${
          diff === 'Easy' ? stats.easy : diff === 'Medium' ? stats.medium : stats.hard
        } solved)`,
      };
    }
  }

  return {
    problem: all[0],
    reason: `All curated ${topicName} questions solved — revisit this classic!`,
  };
}

export function getRecentPracticeTopics(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecentPracticeTopic(topic: string): string[] {
  const clean = topic.trim();
  if (!clean) return getRecentPracticeTopics();
  const prev = getRecentPracticeTopics().filter(
    (t) => t.toLowerCase() !== clean.toLowerCase()
  );
  const next = [clean, ...prev].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}
