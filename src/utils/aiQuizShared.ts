// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ORX5NWUB5U
export type QuizLanguageValue = 'java';
export type QuizDifficultyValue = 'easy' | 'medium' | 'mixed';
export type QuizExplanationStyle = 'hinglish' | 'english';

/**
 * Exact canonical DSA topic names present in `src/data/leetcodeProblems.ts` (`PRACTICE_TOPICS`).
 * Kept in this zero-dependency module so both browser (`src/`) and Vercel serverless (`api/`) share one allowlist.
 */
export const ALLOWED_DSA_TOPICS = [
  'Array',
  'String',
  'Hash Map',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
  'Linked List',
  'Stack',
  'Queue',
  'Recursion',
  'Sorting',
  'Tree',
  'Binary Search Tree',
  'Heap',
  'Graph',
  'Backtracking',
  'Greedy',
  'Dynamic Programming',
  'Math',
  'Bit Manipulation',
] as const;

export type AllowedDsaTopic = (typeof ALLOWED_DSA_TOPICS)[number];

const ALLOWED_DSA_SET = new Map<string, AllowedDsaTopic>(
  ALLOWED_DSA_TOPICS.map((t) => [t.toLowerCase(), t])
);

export function filterAllowedDsaTopics(topics: readonly string[]): AllowedDsaTopic[] {
  const out: AllowedDsaTopic[] = [];
  const seen = new Set<string>();
  for (const raw of topics) {
    const clean = raw.trim().toLowerCase();
    const match = ALLOWED_DSA_SET.get(clean);
    if (match && !seen.has(match)) {
      seen.add(match);
      out.push(match);
    }
  }
  return out.slice(0, 6);
}

/**
 * Strips ASCII/Unicode control chars and collapses repeated whitespace cleanly.
 */
export function stripTopicControlChars(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if ((code >= 0 && code <= 31) || code === 127) {
      out += ' ';
    } else {
      out += raw[i];
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function normalizeAiTopic(raw: string): string {
  return stripTopicControlChars(raw)
    .toLowerCase()
    .replace(/[^a-z0-9\s/+.#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildQuizCacheKey(
  language: QuizLanguageValue,
  topic: string,
  difficulty: QuizDifficultyValue
): string {
  const slug = normalizeAiTopic(topic)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'topic';
  return `${language}__${slug}__${difficulty}__${hashQuizQuestion(`${language}:${normalizeAiTopic(topic)}:${difficulty}`).slice(0, 8)}`;
}

/**
 * Deterministic cross-environment 64-bit FNV-1a hex digest for quiz dedupe & caching.
 */
export function hashQuizQuestion(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}`;
}

export function computeQuestionHash(parts: {
  language: QuizLanguageValue;
  question: string;
  code?: string;
}): string {
  const normQ = stripTopicControlChars(parts.question).toLowerCase();
  const normCode = parts.code ? stripTopicControlChars(parts.code).toLowerCase() : '';
  return hashQuizQuestion(`${parts.language}|${normQ}|${normCode}`);
}
