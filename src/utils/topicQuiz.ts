import { addDays, isValid, parseISO } from 'date-fns';
import { getTopicsForLanguage, QUIZ_TOPICS_BY_ID } from '@/data/quizBank/catalog';
import {
  getCachedQuizQuestionById,
  getCachedQuizQuestionsForTopic,
  loadQuizQuestionsByIds,
  loadQuizQuestionsForTopic,
} from '@/data/quizBank/loader';
import type { QuizDifficultyMode, QuizLanguage, QuizQuestion, QuizTopicMeta } from '@/data/quizBank/types';
import type { QuizAttemptDoc, QuizMasteryLevel, QuizTopicStatsDoc, RoadmapTaskDoc, SmartQuizSuggestion } from '@/types';
import { formatDateKey } from '@/utils/progress';
import { resolveTaskTrack } from '@/utils/taskTrack';

export const QUIZ_QUESTION_COUNT = 5;
export const QUIZ_XP_PER_CORRECT = 5;
export const QUIZ_PERFECT_BONUS_XP = 10;
export const QUIZ_DAILY_XP_CAP = 60;
export const QUIZ_AI_DAILY_XP_CAP = 30;
export const QUIZ_REVISION_INTERVALS = [1, 3, 7, 14] as const;

export interface TopicSearchMatch {
  topic: QuizTopicMeta;
  score: number;
}

export interface PresentedQuizQuestion {
  question: QuizQuestion;
  shuffledOptions: [string, string, string, string];
  /** Maps displayed option index (0..3) -> canonical question.options index (0..3) */
  originalIndices: [number, number, number, number];
  displayedCorrectIndex: number;
}

export interface QuizRewardResult {
  rawXp: number;
  awardedXp: number;
  cappedByDailyLimit: boolean;
  remainingDailyCap: number;
  newDailyQuizXp: number;
}

export type CodeTokenKind = 'keyword' | 'string' | 'number' | 'comment' | 'operator' | 'plain';

export interface CodeToken {
  text: string;
  kind: CodeTokenKind;
}

const JS_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'default', 'break', 'continue', 'try', 'catch', 'finally', 'throw',
  'async', 'await', 'new', 'class', 'extends', 'super', 'this', 'import', 'export',
  'from', 'true', 'false', 'null', 'undefined', 'typeof', 'instanceof', 'of', 'in',
  'console', 'Promise', 'JSON', 'Math', 'Array', 'Object', 'Number', 'String', 'Boolean',
]);

const JAVA_KEYWORDS = new Set([
  'public', 'private', 'protected', 'static', 'final', 'class', 'interface', 'abstract',
  'extends', 'implements', 'void', 'int', 'long', 'double', 'float', 'boolean', 'char',
  'byte', 'short', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case',
  'default', 'break', 'continue', 'try', 'catch', 'finally', 'throw', 'throws', 'new',
  'this', 'super', 'true', 'false', 'null', 'import', 'String', 'System', 'ArrayList',
  'HashMap', 'HashSet', 'Arrays', 'Math', 'Override',
]);

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s/+.#-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (!needle) return true;
  let nIdx = 0;
  for (let hIdx = 0; hIdx < haystack.length && nIdx < needle.length; hIdx += 1) {
    if (haystack[hIdx] === needle[nIdx]) nIdx += 1;
  }
  return nIdx === needle.length;
}

export function extractWeekNumber(weekId?: string | null): number | null {
  if (!weekId) return null;
  const match = weekId.match(/w(\d+)/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Extracts up to 3 smart Java/JS topic quiz suggestions from the user's pending tasks.
 */
export function extractSmartQuizSuggestions(
  tasks: RoadmapTaskDoc[],
  currentWeekId?: string | null,
  maxSuggestions = 3
): SmartQuizSuggestion[] {
  const pending = tasks.filter((t) => !t.done);
  const prioritized = currentWeekId
    ? [...pending.filter((t) => t.weekId === currentWeekId), ...pending.filter((t) => t.weekId !== currentWeekId)]
    : pending;

  const suggestions: SmartQuizSuggestion[] = [];
  const seenTopics = new Set<string>();
  const currentWeekNum = extractWeekNumber(currentWeekId);

  for (const task of prioritized) {
    if (suggestions.length >= maxSuggestions) break;
    const track = resolveTaskTrack(task);
    if (track !== 'java' && track !== 'js') continue;

    const language: QuizLanguage = track === 'js' ? 'javascript' : 'java';
    const topics = getTopicsForLanguage(language);
    const normTitle = normalizeText(task.title);
    const taskWeekNum = extractWeekNumber(task.weekId) ?? currentWeekNum;

    let bestTopic: QuizTopicMeta | null = null;
    let bestScore = 0;

    for (const topic of topics) {
      let score = 0;
      const haystacks = [topic.name, ...topic.aliases, ...topic.keywords];
      for (const h of haystacks) {
        const clean = normalizeText(h);
        if (!clean || clean.length < 2) continue;
        if (normTitle.includes(clean)) {
          score += clean.length >= 5 ? 6 : 4;
        }
      }
      if (taskWeekNum && topic.roadmapWeeks.includes(taskWeekNum)) {
        score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        bestTopic = topic;
      }
    }

    if (bestTopic && bestScore > 0 && !seenTopics.has(bestTopic.id)) {
      seenTopics.add(bestTopic.id);
      suggestions.push({
        language,
        topicId: bestTopic.id,
        topicName: bestTopic.name,
        reasonTaskTitle: task.title,
      });
    }
  }

  // Fallback suggestions tied to the current week (or W1 core) if fewer than 2 matched
  const fallbackPool: Array<{ language: QuizLanguage; id: string }> = [
    { language: 'java', id: 'java-loops' },
    { language: 'javascript', id: 'js-array-methods' },
    { language: 'java', id: 'java-arrays' },
    { language: 'javascript', id: 'js-variables' },
  ];

  for (const fb of fallbackPool) {
    if (suggestions.length >= maxSuggestions) break;
    if (seenTopics.has(fb.id)) continue;
    const topic = QUIZ_TOPICS_BY_ID.get(fb.id);
    if (!topic) continue;
    if (suggestions.length === 0 || (currentWeekNum && topic.roadmapWeeks.includes(currentWeekNum))) {
      seenTopics.add(topic.id);
      suggestions.push({
        language: fb.language,
        topicId: topic.id,
        topicName: topic.name,
      });
    }
  }

  return suggestions.slice(0, maxSuggestions);
}

/**
 * Scores and ranks quiz topics for a language against user search text.
 */
export function searchTopicsFuzzy(language: QuizLanguage, query: string): TopicSearchMatch[] {
  const topics = getTopicsForLanguage(language);
  const q = normalizeText(query);
  if (!q) {
    return topics.map((topic, idx) => ({ topic, score: 100 - idx * 0.01 }));
  }

  const queryTokens = q.split(' ').filter(Boolean);
  const matches: TopicSearchMatch[] = [];

  for (const topic of topics) {
    let score = 0;
    const nameNorm = normalizeText(topic.name);
    const shortId = topic.id.replace(/^(java|js)-/, '');
    const candidates = [topic.name, shortId, ...topic.aliases, ...topic.keywords];

    if (nameNorm === q || shortId === q || topic.aliases.some((a) => normalizeText(a) === q)) {
      score = 120;
    } else if (nameNorm.startsWith(q)) {
      score = 100;
    } else if (nameNorm.includes(q)) {
      score = 88;
    } else {
      for (const candidate of candidates) {
        const cNorm = normalizeText(candidate);
        if (!cNorm) continue;
        if (cNorm.startsWith(q)) score = Math.max(score, 84);
        else if (cNorm.includes(q)) score = Math.max(score, 74);
        else if (q.length >= 3 && q.includes(cNorm) && cNorm.length >= 3) {
          score = Math.max(score, 62);
        }
      }

      if (score === 0 && queryTokens.length > 0) {
        const joined = normalizeText([topic.name, ...topic.aliases, ...topic.keywords].join(' '));
        const matchedTokens = queryTokens.filter((tok) => joined.includes(tok));
        if (matchedTokens.length === queryTokens.length) {
          score = 68;
        } else if (matchedTokens.length > 0) {
          score = 45 + matchedTokens.length * 8;
        } else if (q.length >= 3 && isSubsequence(q.replace(/\s+/g, ''), nameNorm.replace(/\s+/g, ''))) {
          score = 38;
        }
      }
    }

    if (score > 0) {
      matches.push({ topic, score });
    }
  }

  return matches.sort((a, b) => b.score - a.score || a.topic.name.localeCompare(b.topic.name));
}

export function findNearbyTopics(language: QuizLanguage, query: string, limit = 4): QuizTopicMeta[] {
  const topics = getTopicsForLanguage(language);
  const q = normalizeText(query);
  if (!q) return topics.slice(0, limit);

  const ranked = searchTopicsFuzzy(language, q);
  if (ranked.length >= limit) return ranked.slice(0, limit).map((r) => r.topic);

  const picked = new Set(ranked.map((r) => r.topic.id));
  const result = ranked.map((r) => r.topic);
  for (const topic of topics) {
    if (result.length >= limit) break;
    if (!picked.has(topic.id)) {
      picked.add(topic.id);
      result.push(topic);
    }
  }
  return result;
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function presentQuizQuestion(
  question: QuizQuestion,
  rng: () => number = Math.random
): PresentedQuizQuestion {
  const indexOrder = shuffleArray([0, 1, 2, 3] as const, rng);
  const shuffledOptions: [string, string, string, string] = [
    question.options[indexOrder[0]],
    question.options[indexOrder[1]],
    question.options[indexOrder[2]],
    question.options[indexOrder[3]],
  ];
  const originalIndices: [number, number, number, number] = [
    indexOrder[0],
    indexOrder[1],
    indexOrder[2],
    indexOrder[3],
  ];
  const displayedCorrectIndex = originalIndices.indexOf(question.correctIndex);

  return {
    question,
    shuffledOptions,
    originalIndices,
    displayedCorrectIndex: displayedCorrectIndex >= 0 ? displayedCorrectIndex : 0,
  };
}

/**
 * Selects up to `count` unique questions matching difficulty while avoiding recently seen IDs.
 */
export function selectQuizQuestions(params: {
  topicId: string;
  difficulty?: QuizDifficultyMode;
  recentQuestionIds?: string[];
  count?: number;
  rng?: () => number;
  questions?: readonly QuizQuestion[];
}): PresentedQuizQuestion[] {
  const {
    topicId,
    difficulty = 'mixed',
    recentQuestionIds = [],
    count = QUIZ_QUESTION_COUNT,
    rng = Math.random,
    questions,
  } = params;

  const bank = [...(questions ?? getCachedQuizQuestionsForTopic(topicId))];
  if (bank.length === 0) return [];

  const recentSet = new Set(recentQuestionIds);
  const pickWithRecency = (pool: QuizQuestion[], targetCount: number, excluded: Set<string>): QuizQuestion[] => {
    const fresh = shuffleArray(pool.filter((q) => !excluded.has(q.id) && !recentSet.has(q.id)), rng);
    const seen = shuffleArray(pool.filter((q) => !excluded.has(q.id) && recentSet.has(q.id)), rng);
    const chosen: QuizQuestion[] = [];
    for (const q of [...fresh, ...seen]) {
      if (chosen.length >= targetCount) break;
      chosen.push(q);
      excluded.add(q.id);
    }
    return chosen;
  };

  const selected: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  if (difficulty === 'easy' || difficulty === 'medium') {
    const primary = bank.filter((q) => q.difficulty === difficulty);
    selected.push(...pickWithRecency(primary, count, usedIds));
    if (selected.length < count) {
      selected.push(...pickWithRecency(bank, count - selected.length, usedIds));
    }
  } else {
    // Mixed tries to balance easy & medium questions while always preferring unseen questions
    const easyPool = bank.filter((q) => q.difficulty === 'easy');
    const mediumPool = bank.filter((q) => q.difficulty === 'medium');
    const freshEasy = shuffleArray(easyPool.filter((q) => !recentSet.has(q.id)), rng);
    const freshMedium = shuffleArray(mediumPool.filter((q) => !recentSet.has(q.id)), rng);
    const easyTarget = Math.min(freshEasy.length, Math.ceil(count / 2));
    const mediumTarget = Math.min(freshMedium.length, count - easyTarget);

    for (const q of freshEasy.slice(0, easyTarget)) {
      selected.push(q);
      usedIds.add(q.id);
    }
    for (const q of freshMedium.slice(0, mediumTarget)) {
      selected.push(q);
      usedIds.add(q.id);
    }
    if (selected.length < count) {
      selected.push(...pickWithRecency(bank, count - selected.length, usedIds));
    }
  }

  return shuffleArray(selected, rng).map((q) => presentQuizQuestion(q, rng));
}

export async function selectQuizQuestionsAsync(params: {
  topicId: string;
  difficulty?: QuizDifficultyMode;
  recentQuestionIds?: string[];
  count?: number;
  rng?: () => number;
}): Promise<PresentedQuizQuestion[]> {
  const bank = await loadQuizQuestionsForTopic(params.topicId);
  return selectQuizQuestions({ ...params, questions: bank });
}

export function buildPresentedFromQuestionIds(
  questionIds: string[],
  rng: () => number = Math.random
): PresentedQuizQuestion[] {
  const uniqueIds = Array.from(new Set(questionIds));
  const picked: PresentedQuizQuestion[] = [];
  for (const id of uniqueIds) {
    const q = getCachedQuizQuestionById(id);
    if (q) picked.push(presentQuizQuestion(q, rng));
  }
  return picked;
}

export async function buildPresentedFromQuestionIdsAsync(
  questionIds: string[],
  rng: () => number = Math.random
): Promise<PresentedQuizQuestion[]> {
  const uniqueIds = Array.from(new Set(questionIds));
  const questions = await loadQuizQuestionsByIds(uniqueIds);
  return questions.map((q) => presentQuizQuestion(q, rng));
}

export function presentQuestionsBatch(
  questions: readonly QuizQuestion[],
  rng: () => number = Math.random
): PresentedQuizQuestion[] {
  return questions.map((q) => presentQuizQuestion(q, rng));
}

export function scoreQuizAnswers(
  questions: readonly QuizQuestion[],
  canonicalAnswers: readonly number[]
): { score: number; wrongQuestionIds: string[]; correctQuestionIds: string[] } {
  let score = 0;
  const wrongQuestionIds: string[] = [];
  const correctQuestionIds: string[] = [];

  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    const chosen = canonicalAnswers[i] ?? -1;
    if (chosen === q.correctIndex) {
      score += 1;
      correctQuestionIds.push(q.id);
    } else {
      wrongQuestionIds.push(q.id);
    }
  }

  return { score, wrongQuestionIds, correctQuestionIds };
}

export function getQuizXpEarnedToday(
  attempts: readonly QuizAttemptDoc[],
  now: Date = new Date(),
  sourceFilter?: 'bank' | 'ai'
): number {
  const todayKey = formatDateKey(now);
  let total = 0;
  for (const attempt of attempts) {
    if (!attempt.finishedAt) continue;
    if (sourceFilter && (attempt.source ?? 'bank') !== sourceFilter) continue;
    const parsed = parseISO(attempt.finishedAt);
    const key = isValid(parsed) ? formatDateKey(parsed) : attempt.finishedAt.slice(0, 10);
    if (key === todayKey && typeof attempt.xpEarned === 'number' && attempt.xpEarned > 0) {
      total += attempt.xpEarned;
    }
  }
  return total;
}

export function calculateQuizReward(params: {
  correctCount: number;
  totalCount: number;
  existingDailyQuizXp: number;
  isAiQuiz?: boolean;
  countedForXp?: boolean;
}): QuizRewardResult {
  const {
    correctCount,
    totalCount,
    existingDailyQuizXp,
    isAiQuiz = false,
    countedForXp = true,
  } = params;
  const activeCap = isAiQuiz ? QUIZ_AI_DAILY_XP_CAP : QUIZ_DAILY_XP_CAP;
  if (!countedForXp) {
    return {
      rawXp: 0,
      awardedXp: 0,
      cappedByDailyLimit: false,
      remainingDailyCap: Math.max(0, activeCap - existingDailyQuizXp),
      newDailyQuizXp: existingDailyQuizXp,
    };
  }

  const bonus = totalCount === QUIZ_QUESTION_COUNT && correctCount === QUIZ_QUESTION_COUNT ? QUIZ_PERFECT_BONUS_XP : 0;
  const rawXp = Math.max(0, correctCount) * QUIZ_XP_PER_CORRECT + bonus;
  const remaining = Math.max(0, activeCap - Math.max(0, existingDailyQuizXp));
  const awardedXp = Math.min(rawXp, remaining);

  return {
    rawXp,
    awardedXp,
    cappedByDailyLimit: rawXp > awardedXp,
    remainingDailyCap: Math.max(0, remaining - awardedXp),
    newDailyQuizXp: Math.max(0, existingDailyQuizXp) + awardedXp,
  };
}

export function computeMasteryLevel(score: number): QuizMasteryLevel {
  if (score >= 4) return 'mastered';
  if (score === 3) return 'developing';
  return 'novice';
}

export function getMasteryBadgeMeta(score: number): {
  level: QuizMasteryLevel;
  label: string;
  variant: 'success' | 'gold' | 'red';
} {
  if (score >= 4) {
    return { level: 'mastered', label: `${score}/5 Mastered`, variant: 'success' };
  }
  if (score === 3) {
    return { level: 'developing', label: `${score}/5 Growing`, variant: 'gold' };
  }
  return { level: 'novice', label: `${score}/5 Revise`, variant: 'red' };
}

export function nextQuizRevisionSchedule(params: {
  currentIntervalDays?: number | null;
  rating: 'easy' | 'hard';
  todayDateKey: string;
}): { intervalDays: number; nextDateKey: string } {
  const { currentIntervalDays, rating, todayDateKey } = params;
  const baseDate = parseISO(todayDateKey);
  const safeDate = isValid(baseDate) ? baseDate : new Date();

  if (rating === 'hard') {
    return {
      intervalDays: QUIZ_REVISION_INTERVALS[0],
      nextDateKey: formatDateKey(addDays(safeDate, QUIZ_REVISION_INTERVALS[0])),
    };
  }

  const currentIdx = QUIZ_REVISION_INTERVALS.findIndex((d) => d === currentIntervalDays);
  const nextIdx = currentIdx === -1
    ? 0
    : Math.min(currentIdx + 1, QUIZ_REVISION_INTERVALS.length - 1);
  const intervalDays = QUIZ_REVISION_INTERVALS[nextIdx];
  return {
    intervalDays,
    nextDateKey: formatDateKey(addDays(safeDate, intervalDays)),
  };
}

export function buildTopicStatsUpdate(params: {
  prev?: QuizTopicStatsDoc | null;
  attempt: QuizAttemptDoc;
  wrongQuestionIdsInAttempt: string[];
  correctQuestionIdsInAttempt: string[];
  isRetryWrongOnly?: boolean;
  todayDateKey?: string;
}): QuizTopicStatsDoc {
  const {
    prev,
    attempt,
    wrongQuestionIdsInAttempt,
    correctQuestionIdsInAttempt,
    isRetryWrongOnly = false,
    todayDateKey = formatDateKey(new Date()),
  } = params;

  const wrongSet = new Set(prev?.wrongQuestionIds ?? []);
  for (const id of correctQuestionIdsInAttempt) wrongSet.delete(id);
  for (const id of wrongQuestionIdsInAttempt) wrongSet.add(id);

  const recentMerged = Array.from(
    new Set([...attempt.questionIds, ...(prev?.recentQuestionIds ?? [])])
  ).slice(0, 15);

  const nextWrongIds = Array.from(wrongSet).slice(0, 30);
  const normalizedAttemptScore = isRetryWrongOnly
    ? prev?.lastScore ?? attempt.score
    : attempt.score;
  const bestScore = isRetryWrongOnly
    ? prev?.bestScore ?? attempt.score
    : Math.max(prev?.bestScore ?? 0, attempt.score);

  let revisitNextAt: string | null = null;
  let revisitIntervalDays: number | null = null;
  if (nextWrongIds.length > 0) {
    if (wrongQuestionIdsInAttempt.length > 0) {
      const sched = nextQuizRevisionSchedule({
        currentIntervalDays: prev?.revisitIntervalDays,
        rating: 'hard',
        todayDateKey,
      });
      revisitNextAt = sched.nextDateKey;
      revisitIntervalDays = sched.intervalDays;
    } else {
      const sched = nextQuizRevisionSchedule({
        currentIntervalDays: prev?.revisitIntervalDays,
        rating: 'easy',
        todayDateKey,
      });
      revisitNextAt = sched.nextDateKey;
      revisitIntervalDays = sched.intervalDays;
    }
  }

  return {
    topicId: attempt.topicId,
    language: attempt.language,
    topicName: attempt.topicName,
    bestScore,
    lastScore: normalizedAttemptScore,
    attempts: (prev?.attempts ?? 0) + (isRetryWrongOnly ? 0 : 1),
    masteryLevel: computeMasteryLevel(bestScore),
    recentQuestionIds: recentMerged,
    wrongQuestionIds: nextWrongIds,
    revisitNextAt,
    revisitIntervalDays,
    lastAttemptAt: attempt.finishedAt || new Date().toISOString(),
  };
}

export function getDueQuizRevisions(
  statsByTopic: Record<string, QuizTopicStatsDoc>,
  todayDateKey: string = formatDateKey(new Date())
): QuizTopicStatsDoc[] {
  return Object.values(statsByTopic)
    .filter((s) => (s.wrongQuestionIds?.length ?? 0) > 0)
    .sort((a, b) => {
      const aDue = !a.revisitNextAt || a.revisitNextAt <= todayDateKey ? 0 : 1;
      const bDue = !b.revisitNextAt || b.revisitNextAt <= todayDateKey ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return (b.wrongQuestionIds?.length ?? 0) - (a.wrongQuestionIds?.length ?? 0);
    });
}

/**
 * Tiny CSS-only syntax highlighter for <= 10 line Java / JavaScript snippets.
 */
export function tokenizeCodeLine(line: string, language: QuizLanguage): CodeToken[] {
  const keywords = language === 'java' ? JAVA_KEYWORDS : JS_KEYWORDS;
  const tokens: CodeToken[] = [];
  const regex = /(\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b|===|!==|==|!=|<=|>=|=>|\+\+|--|&&|\|\||[+\-*/%=<>!&|]+)/g;

  let lastIndex = 0;
  for (const match of line.matchAll(regex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, idx), kind: 'plain' });
    }
    const val = match[0];
    if (val.startsWith('//')) {
      tokens.push({ text: val, kind: 'comment' });
    } else if (val.startsWith('"') || val.startsWith("'") || val.startsWith('`')) {
      tokens.push({ text: val, kind: 'string' });
    } else if (/^\d/.test(val)) {
      tokens.push({ text: val, kind: 'number' });
    } else if (/^[A-Za-z_$]/.test(val)) {
      tokens.push({ text: val, kind: keywords.has(val) ? 'keyword' : 'plain' });
    } else {
      tokens.push({ text: val, kind: 'operator' });
    }
    lastIndex = idx + val.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: 'plain' });
  }
  if (tokens.length === 0) {
    tokens.push({ text: '', kind: 'plain' });
  }
  return tokens;
}
