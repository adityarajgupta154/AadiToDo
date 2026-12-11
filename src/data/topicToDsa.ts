import {
  getLeetCodeTopicFallbackUrl,
  LEETCODE_PROBLEMS,
  toLeetCodeTopicSlug,
  type CuratedProblem,
} from '@/data/leetcodeProblems';
import { QUIZ_TOPICS_BY_ID } from '@/data/quizBank/catalog';
import type { QuizDifficultyMode, QuizLanguage } from '@/data/quizBank/types';
import type { LeetCodeQuestionDoc } from '@/types';
import { filterAllowedDsaTopics } from '@/utils/aiQuizShared';
import { findTrackedMatch } from '@/utils/practiceFinder';

export interface TopicDsaMapping {
  dsaTopics: string[];
  note?: string;
  fallbackUrl: string;
  fallbackLabel: string;
}

export const TOPIC_TO_DSA_MAP: Record<string, TopicDsaMapping> = {
  // === JAVA MAPPINGS ===
  'java-variables': {
    dsaTopics: ['Math', 'Bit Manipulation'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Math')),
    fallbackLabel: 'See all Math problems on LeetCode',
  },
  'java-operators': {
    dsaTopics: ['Bit Manipulation', 'Math', 'Array'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Bit Manipulation')),
    fallbackLabel: 'See all Bit Manipulation problems on LeetCode',
  },
  'java-conditionals': {
    dsaTopics: ['Array', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'java-loops': {
    dsaTopics: ['Array', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array & Math problems on LeetCode',
  },
  'java-methods': {
    dsaTopics: ['Array', 'Recursion', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Recursion')),
    fallbackLabel: 'See all Recursion problems on LeetCode',
  },
  'java-arrays': {
    dsaTopics: ['Array', 'Two Pointers', 'Sliding Window', 'Sorting'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'java-strings': {
    dsaTopics: ['String', 'Two Pointers', 'Hash Map'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('String')),
    fallbackLabel: 'See all String problems on LeetCode',
  },
  'java-2d-arrays': {
    dsaTopics: ['Array', 'Binary Search', 'Graph'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Matrix / Array problems on LeetCode',
  },
  'java-oop-basics': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-constructors': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-inheritance': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-polymorphism': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-encapsulation': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-interfaces': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'java-exceptions': {
    dsaTopics: ['String', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('String')),
    fallbackLabel: 'See all String parsing problems on LeetCode',
  },
  'java-collections': {
    dsaTopics: ['Hash Map', 'Array', 'Heap'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Hash Map')),
    fallbackLabel: 'See all Hash Table problems on LeetCode',
  },
  'java-recursion': {
    dsaTopics: ['Recursion', 'Backtracking', 'Tree'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Recursion')),
    fallbackLabel: 'See all Recursion problems on LeetCode',
  },
  'java-complexity': {
    dsaTopics: ['Array', 'Binary Search', 'Two Pointers'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Binary Search')),
    fallbackLabel: 'See all Binary Search problems on LeetCode',
  },

  // === JAVASCRIPT MAPPINGS ===
  'js-variables': {
    dsaTopics: ['Math', 'Array'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Math')),
    fallbackLabel: 'See all Math problems on LeetCode',
  },
  'js-types-coercion': {
    dsaTopics: ['Math', 'String'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('String')),
    fallbackLabel: 'See all String problems on LeetCode',
  },
  'js-operators-equality': {
    dsaTopics: ['Bit Manipulation', 'Math', 'Array'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Bit Manipulation')),
    fallbackLabel: 'See all Bit Manipulation problems on LeetCode',
  },
  'js-conditionals': {
    dsaTopics: ['Array', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'js-loops': {
    dsaTopics: ['Array', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array & Math problems on LeetCode',
  },
  'js-functions': {
    dsaTopics: ['Recursion', 'Array', 'Math'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Recursion')),
    fallbackLabel: 'See all Recursion problems on LeetCode',
  },
  'js-scope-hoisting': {
    dsaTopics: ['Recursion', 'Array'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'js-array-methods': {
    dsaTopics: ['Array', 'Two Pointers', 'Sliding Window', 'Sorting'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'js-strings': {
    dsaTopics: ['String', 'Two Pointers', 'Hash Map'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('String')),
    fallbackLabel: 'See all String problems on LeetCode',
  },
  'js-objects': {
    dsaTopics: ['Hash Map', 'Array'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Hash Map')),
    fallbackLabel: 'See all Hash Table problems on LeetCode',
  },
  'js-destructuring-spread': {
    dsaTopics: ['Array', 'Hash Map'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Array')),
    fallbackLabel: 'See all Array problems on LeetCode',
  },
  'js-closures': {
    dsaTopics: ['Hash Map', 'Dynamic Programming'],
    note: 'Great for memoization & stateful callbacks — solve these Hash Map / DP problems in JavaScript.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Hash Map')),
    fallbackLabel: 'See all Hash Table problems on LeetCode',
  },
  'js-classes': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'js-this': {
    dsaTopics: [],
    note: 'No direct DSA practice for this topic — try Design problems later.',
    fallbackUrl: 'https://leetcode.com/problemset/',
    fallbackLabel: 'Browse LeetCode problemset',
  },
  'js-dom-events': {
    dsaTopics: ['Stack', 'Queue', 'Tree'],
    note: 'DOM trees & event propagation mirror Tree + Stack/Queue traversal — try these in JavaScript.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Tree')),
    fallbackLabel: 'See all Tree problems on LeetCode',
  },
  'js-promises': {
    dsaTopics: ['Queue'],
    note: 'Async task queues connect naturally to Queue scheduling problems.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Queue')),
    fallbackLabel: 'See all Queue problems on LeetCode',
  },
  'js-async-fetch': {
    dsaTopics: ['Queue', 'Hash Map'],
    note: 'API caching & request queues pair nicely with Hash Map & Queue problems.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Hash Map')),
    fallbackLabel: 'See all Hash Table problems on LeetCode',
  },
  'js-json': {
    dsaTopics: ['String', 'Stack', 'Hash Map'],
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('String')),
    fallbackLabel: 'See all String problems on LeetCode',
  },
  'js-modules': {
    dsaTopics: ['Graph'],
    note: 'Module dependency resolution is a DAG topological sort — try these Graph problems.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Graph')),
    fallbackLabel: 'See all Graph problems on LeetCode',
  },
  'js-event-loop': {
    dsaTopics: ['Queue', 'Stack'],
    note: 'Call stack + microtask/task queues mirror Stack & Queue mechanics.',
    fallbackUrl: getLeetCodeTopicFallbackUrl(toLeetCodeTopicSlug('Queue')),
    fallbackLabel: 'See all Queue problems on LeetCode',
  },
};

export interface RelatedDsaRecommendation {
  languagePrompt: string;
  orderedProblems: CuratedProblem[];
  stretchProblem: CuratedProblem | null;
  suggestRevision: boolean;
  note?: string;
  fallbackUrl: string;
  fallbackLabel: string;
}

function buildRecommendedFromDsaTopics(input: {
  dsaTopics: string[];
  language: QuizLanguage;
  topicLabel: string;
  score: number;
  difficultyMode: QuizDifficultyMode;
  userQuestions: LeetCodeQuestionDoc[];
  note?: string;
  fallbackUrl?: string;
  fallbackLabel?: string;
}): RelatedDsaRecommendation {
  const {
    dsaTopics,
    language,
    topicLabel,
    score,
    difficultyMode,
    userQuestions,
    note,
    fallbackUrl,
    fallbackLabel,
  } = input;

  const languagePrompt =
    language === 'java'
      ? `Solve these in Java to cement ${topicLabel}`
      : `Solve these in JavaScript to cement ${topicLabel}`;

  if (dsaTopics.length === 0) {
    return {
      languagePrompt,
      orderedProblems: [],
      stretchProblem: null,
      suggestRevision: score <= 2,
      note: note ?? 'No direct DSA practice mapped for this topic — focus on clean code patterns.',
      fallbackUrl: fallbackUrl ?? 'https://leetcode.com/problemset/',
      fallbackLabel: fallbackLabel ?? `Browse ${topicLabel} problems on LeetCode`,
    };
  }

  const tagSet = new Set(dsaTopics.map((t) => t.toLowerCase()));
  const matching = LEETCODE_PROBLEMS.filter(
    (p) => !p.premium && p.topics.some((t) => tagSet.has(t.toLowerCase()))
  );

  const sortCandidates = (list: CuratedProblem[]) =>
    [...list].sort((a, b) => {
      const aSolved = findTrackedMatch(a, userQuestions)?.status === 'Solved' ? 1 : 0;
      const bSolved = findTrackedMatch(b, userQuestions)?.status === 'Solved' ? 1 : 0;
      if (aSolved !== bSolved) return aSolved - bSolved;
      const aPrimaryTag = a.topics[0] && dsaTopics[0] === a.topics[0] ? 0 : 1;
      const bPrimaryTag = b.topics[0] && dsaTopics[0] === b.topics[0] ? 0 : 1;
      if (aPrimaryTag !== bPrimaryTag) return aPrimaryTag - bPrimaryTag;
      const aCurated = a.list?.length ?? 0;
      const bCurated = b.list?.length ?? 0;
      return bCurated - aCurated || a.number - b.number;
    });

  const easy = sortCandidates(matching.filter((p) => p.difficulty === 'Easy')).slice(0, 3);
  const medium = sortCandidates(matching.filter((p) => p.difficulty === 'Medium')).slice(0, 2);
  const hard = sortCandidates(matching.filter((p) => p.difficulty === 'Hard')).slice(0, 1);

  const orderedProblems = score >= 4 ? [...medium, ...easy] : [...easy, ...medium];
  const includeStretch = score >= 4 && difficultyMode !== 'easy' && hard.length > 0;
  const primarySlug = toLeetCodeTopicSlug(dsaTopics[0]);

  return {
    languagePrompt,
    orderedProblems,
    stretchProblem: includeStretch ? hard[0] : null,
    suggestRevision: score <= 2,
    note,
    fallbackUrl: fallbackUrl ?? getLeetCodeTopicFallbackUrl(primarySlug),
    fallbackLabel: fallbackLabel ?? `See all ${dsaTopics[0]} problems on LeetCode`,
  };
}

export function pickRelatedDsaForTopic(input: {
  topicId: string;
  language: QuizLanguage;
  score: number;
  difficultyMode: QuizDifficultyMode;
  userQuestions: LeetCodeQuestionDoc[];
}): RelatedDsaRecommendation {
  const { topicId, language, score, difficultyMode, userQuestions } = input;
  const mapping = TOPIC_TO_DSA_MAP[topicId];
  const topicName = QUIZ_TOPICS_BY_ID.get(topicId)?.name ?? topicId;

  return buildRecommendedFromDsaTopics({
    dsaTopics: mapping?.dsaTopics ?? [],
    language,
    topicLabel: topicName,
    score,
    difficultyMode,
    userQuestions,
    note: mapping?.note,
    fallbackUrl: mapping?.fallbackUrl,
    fallbackLabel: mapping?.fallbackLabel,
  });
}

export function pickRelatedDsaForAiTopics(input: {
  dsaTopics: readonly string[];
  language: QuizLanguage;
  topicName: string;
  score: number;
  difficultyMode: QuizDifficultyMode;
  userQuestions: LeetCodeQuestionDoc[];
}): RelatedDsaRecommendation {
  const safeTopics = filterAllowedDsaTopics(input.dsaTopics);
  return buildRecommendedFromDsaTopics({
    dsaTopics: safeTopics,
    language: input.language,
    topicLabel: input.topicName,
    score: input.score,
    difficultyMode: input.difficultyMode,
    userQuestions: input.userQuestions,
    note:
      safeTopics.length === 0
        ? 'This custom topic focuses on language/API concepts rather than direct LeetCode problems.'
        : undefined,
  });
}
