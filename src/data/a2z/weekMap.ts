// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-7XEZTAQ7YN
import type { MonthNumber } from '@/types';
import type { A2zGroup, A2zItem, A2zProgressSectionDoc, A2zSection, A2zSettingsDoc, A2zSheet } from './types';

export interface A2zWeekMappingEntry {
  weekId: string;
  weekIndex: number;
  month: MonthNumber;
  label: string;
  groupIds: string[];
  weeklyQuota: number;
}

export interface A2zSectionQuizSuggestion {
  language: 'java';
  topicId: string;
  label: string;
}

/**
 * Maps Striver A2Z section IDs to relevant Topic Quiz topics for "Take a quick quiz first".
 */
export const A2Z_SECTION_TO_QUIZ_TOPIC: Record<string, A2zSectionQuizSuggestion> = {
  'beginner-problems': {
    language: 'java',
    topicId: 'java-loops',
    label: 'Loops & Fundamentals',
  },
  sorting: {
    language: 'java',
    topicId: 'java-complexity',
    label: 'Time & Space Complexity',
  },
  arrays: {
    language: 'java',
    topicId: 'java-arrays',
    label: 'Arrays',
  },
  hashing: {
    language: 'java',
    topicId: 'java-collections',
    label: 'Collections (HashMap/HashSet)',
  },
  'binary-search': {
    language: 'java',
    topicId: 'java-arrays',
    label: 'Arrays & Binary Search',
  },
  'strings-basic-and-medium': {
    language: 'java',
    topicId: 'java-strings',
    label: 'Strings',
  },
  recursion: {
    language: 'java',
    topicId: 'java-recursion',
    label: 'Recursion',
  },
  'linked-list': {
    language: 'java',
    topicId: 'java-oop-basics',
    label: 'OOP & References',
  },
  'stack-queues': {
    language: 'java',
    topicId: 'java-collections',
    label: 'Collections',
  },
  'sliding-window-2-pointer': {
    language: 'java',
    topicId: 'java-arrays',
    label: 'Arrays & Two Pointers',
  },
  'strings-advanced-algo': {
    language: 'java',
    topicId: 'java-strings',
    label: 'Strings',
  },
  maths: {
    language: 'java',
    topicId: 'java-operators',
    label: 'Operators & Maths',
  },
};

/**
 * Recommended 24-week Striver A2Z DSA mapping.
 * Weekly quotas align with Month DSA targets (Month 1: 30, Month 2 cum: 65, Month 4 cum: 120+)
 * while keeping ~3.5h/day balanced alongside core dev tasks.
 */
export const DEFAULT_A2Z_WEEK_MAPPINGS: A2zWeekMappingEntry[] = [
  {
    weekId: 'w1',
    weekIndex: 1,
    month: 1,
    label: 'Language Basics, Patterns & Time Complexity',
    groupIds: [
      'beginner-problems/language-basics',
      'beginner-problems/logic-building-patterns',
      'beginner-problems/patterns',
      'beginner-problems/time-complexity',
    ],
    weeklyQuota: 7,
  },
  {
    weekId: 'w2',
    weekIndex: 2,
    month: 1,
    label: 'Basic Maths, Collections, Basic Arrays & Strings',
    groupIds: [
      'beginner-problems/standard-libraries-and-collections',
      'beginner-problems/concept-basics',
      'beginner-problems/basic-maths',
      'beginner-problems/basic-arrays',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w3',
    weekIndex: 3,
    month: 1,
    label: 'Basic Hashing, Strings, Recursion & Sorting',
    groupIds: [
      'beginner-problems/basic-hashing',
      'beginner-problems/basic-strings',
      'beginner-problems/basic-recursion',
      'sorting/algorithms',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w4',
    weekIndex: 4,
    month: 1,
    label: 'Sorting Consolidation & Arrays Fundamentals',
    groupIds: ['sorting/algorithms', 'arrays/fundamentals'],
    weeklyQuota: 7,
  },
  {
    weekId: 'w5',
    weekIndex: 5,
    month: 2,
    label: 'Arrays Logic Building & Single Linked-List',
    groupIds: [
      'arrays/logic-building',
      'arrays/faqs-medium',
      'linked-list/fundamentals-single-ll',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w6',
    weekIndex: 6,
    month: 2,
    label: 'Linked-List, Hashing & Stack/Queues Implementation',
    groupIds: [
      'linked-list/fundamentals-doubly-ll',
      'linked-list/logic-building',
      'hashing/theory',
      'hashing/faqs',
      'stack-queues/implementation',
    ],
    weeklyQuota: 9,
  },
  {
    weekId: 'w7',
    weekIndex: 7,
    month: 2,
    label: 'Binary Search Fundamentals & Logic Building',
    groupIds: [
      'binary-search/fundamentals',
      'binary-search/logic-building',
      'binary-search/on-answers',
    ],
    weeklyQuota: 9,
  },
  {
    weekId: 'w8',
    weekIndex: 8,
    month: 2,
    label: 'Binary Search FAQs, Strings & Binary Trees Intro',
    groupIds: [
      'binary-search/faqs',
      'strings-basic-and-medium/parentheses',
      'strings-basic-and-medium/string-conversions',
      'strings-basic-and-medium/substring-problems',
      'binary-trees/theory-traversals',
    ],
    weeklyQuota: 9,
  },
  {
    weekId: 'w9',
    weekIndex: 9,
    month: 3,
    label: 'Binary Trees Medium & FAQs',
    groupIds: ['binary-trees/medium-problems', 'binary-trees/faqs'],
    weeklyQuota: 10,
  },
  {
    weekId: 'w10',
    weekIndex: 10,
    month: 3,
    label: 'Binary Trees Construction & Binary Search Trees',
    groupIds: [
      'binary-trees/construction-problems',
      'binary-trees/traversal-in-constant-space',
      'binary-search-trees/theory-and-basics',
      'binary-search-trees/medium',
      'binary-search-trees/faqs',
    ],
    weeklyQuota: 10,
  },
  {
    weekId: 'w11',
    weekIndex: 11,
    month: 3,
    label: 'Recursion Backtracking & Arrays FAQs (Hard)',
    groupIds: [
      'recursion/implementation-problems',
      'recursion/subsequence-pattern-problems',
      'recursion/faqs-medium',
      'recursion/hard',
      'recursion/faqs-hard',
      'arrays/faqs-hard',
    ],
    weeklyQuota: 10,
  },
  {
    weekId: 'w12',
    weekIndex: 12,
    month: 3,
    label: 'Sliding Window & 2-Pointer Patterns',
    groupIds: [
      'sliding-window-2-pointer/pattern-and-template',
      'sliding-window-2-pointer/constant-window',
      'sliding-window-2-pointer/longest-and-smallest-window-problems',
      'sliding-window-2-pointer/counting-subarrays-substrings-problems',
    ],
    weeklyQuota: 10,
  },
  {
    weekId: 'w13',
    weekIndex: 13,
    month: 4,
    label: 'Greedy Algorithms & Bit Manipulation',
    groupIds: [
      'greedy-algorithms/easy',
      'greedy-algorithms/scheduling-and-interval-problems',
      'greedy-algorithms/hard',
      'bit-manipulation/theory',
      'bit-manipulation/bit-fundamentals',
      'bit-manipulation/problems',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w14',
    weekIndex: 14,
    month: 4,
    label: 'Monotonic Stack, Queues FAQs & Linked-List Hard',
    groupIds: [
      'stack-queues/prefix-infix-and-postfix-conversions',
      'stack-queues/monotonic-stack',
      'stack-queues/faqs',
      'linked-list/faqs-medium',
      'linked-list/faqs-hard',
      'linked-list/faqs-dll',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w15',
    weekIndex: 15,
    month: 4,
    label: 'Heaps & Binary Search on 2D Arrays',
    groupIds: ['heaps/theory-and-implementation', 'binary-search/2d-arrays'],
    weeklyQuota: 8,
  },
  {
    weekId: 'w16',
    weekIndex: 16,
    month: 4,
    label: 'Graphs Traversals, Cycles & Topo Patterns',
    groupIds: [
      'graphs/theory-and-traversals',
      'graphs/traversal-problems',
      'graphs/cycles',
      'graphs/hard-problems',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w17',
    weekIndex: 17,
    month: 5,
    label: 'Graphs Shortest Path, MST & Hard II',
    groupIds: [
      'graphs/shortest-path-algorithms',
      'graphs/minimum-spanning-tree',
      'graphs/hard-problems-ii',
      'graphs/additional-algorithms',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w18',
    weekIndex: 18,
    month: 5,
    label: 'Dynamic Programming: 1D, Grids & Stocks',
    groupIds: [
      'dynamic-programming/introduction',
      'dynamic-programming/1d-dp',
      'dynamic-programming/2d-dp',
      'dynamic-programming/dp-on-grids',
      'dynamic-programming/dp-on-stocks',
    ],
    weeklyQuota: 8,
  },
  {
    weekId: 'w19',
    weekIndex: 19,
    month: 5,
    label: 'Dynamic Programming: Subsequences & LIS',
    groupIds: ['dynamic-programming/dp-on-subsequences', 'dynamic-programming/lis'],
    weeklyQuota: 8,
  },
  {
    weekId: 'w20',
    weekIndex: 20,
    month: 5,
    label: 'Dynamic Programming: Strings & MCM',
    groupIds: ['dynamic-programming/dp-on-strings', 'dynamic-programming/mcm-dp'],
    weeklyQuota: 8,
  },
  {
    weekId: 'w21',
    weekIndex: 21,
    month: 6,
    label: 'Tries & Prefix Trees',
    groupIds: ['tries/theory', 'tries/problems'],
    weeklyQuota: 6,
  },
  {
    weekId: 'w22',
    weekIndex: 22,
    month: 6,
    label: 'Advanced Strings & Maths (Sieve)',
    groupIds: [
      'strings-advanced-algo/medium-problems',
      'strings-advanced-algo/advanced-problems-less-asked',
      'maths/sieve-of-eratosthenes',
    ],
    weeklyQuota: 6,
  },
  {
    weekId: 'w23',
    weekIndex: 23,
    month: 6,
    label: 'Interview FAQs Revision I (Arrays, Trees, Graphs)',
    groupIds: ['arrays/faqs-medium', 'binary-trees/faqs', 'graphs/shortest-path-algorithms'],
    weeklyQuota: 6,
  },
  {
    weekId: 'w24',
    weekIndex: 24,
    month: 6,
    label: 'Interview FAQs Revision II (DP, Stack/Queues, Mixed)',
    groupIds: ['dynamic-programming/dp-on-subsequences', 'stack-queues/faqs'],
    weeklyQuota: 6,
  },
];

export const DEFAULT_A2Z_WEEK_MAP_BY_ID = new Map(
  DEFAULT_A2Z_WEEK_MAPPINGS.map((m) => [m.weekId, m])
);

export function getEffectiveWeekGroupIds(
  weekId: string,
  settings?: A2zSettingsDoc | null
): string[] {
  const override = settings?.weekMapOverrides?.[weekId];
  if (Array.isArray(override) && override.length > 0) {
    return override;
  }
  return DEFAULT_A2Z_WEEK_MAP_BY_ID.get(weekId)?.groupIds ?? [];
}

export interface WeekA2zGroupEntry {
  section: A2zSection;
  group: A2zGroup;
  done: number;
  total: number;
}

export interface WeekA2zUnsolvedItem {
  item: A2zItem;
  section: A2zSection;
  group: A2zGroup;
}

export interface WeekA2zSummary {
  weekId: string;
  label: string;
  weeklyQuota: number;
  groups: WeekA2zGroupEntry[];
  doneProblems: number;
  totalProblems: number;
  percent: number;
  nextUnsolved: WeekA2zUnsolvedItem[];
  primarySectionId: string | null;
  quizTopic: A2zSectionQuizSuggestion | null;
}

export function getWeekA2zSummary(
  weekId: string,
  sheet: A2zSheet,
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>,
  settings?: A2zSettingsDoc | null,
  unsolvedLimit = 3
): WeekA2zSummary {
  const baseMapping = DEFAULT_A2Z_WEEK_MAP_BY_ID.get(weekId);
  const groupIds = getEffectiveWeekGroupIds(weekId, settings);
  const groupLookup = new Map<string, { section: A2zSection; group: A2zGroup }>();

  for (const sec of sheet.sections) {
    for (const grp of sec.groups) {
      groupLookup.set(grp.id, { section: sec, group: grp });
    }
  }

  const groups: WeekA2zGroupEntry[] = [];
  const nextUnsolved: WeekA2zUnsolvedItem[] = [];
  let doneProblems = 0;
  let totalProblems = 0;

  for (const gid of groupIds) {
    const found = groupLookup.get(gid);
    if (!found) continue;
    const { section, group } = found;
    const itemsMap = progressBySection[section.id]?.items;
    let grpDone = 0;
    let grpTotal = 0;

    for (const item of group.items) {
      if (item.kind !== 'problem') continue;
      grpTotal += 1;
      if (itemsMap?.[item.id]?.done) {
        grpDone += 1;
      } else if (nextUnsolved.length < unsolvedLimit) {
        nextUnsolved.push({ item, section, group });
      }
    }

    groups.push({ section, group, done: grpDone, total: grpTotal });
    doneProblems += grpDone;
    totalProblems += grpTotal;
  }

  const primarySectionId =
    nextUnsolved[0]?.section.id ?? groups[0]?.section.id ?? null;
  const quizTopic = primarySectionId
    ? A2Z_SECTION_TO_QUIZ_TOPIC[primarySectionId] ?? null
    : null;

  return {
    weekId,
    label: baseMapping?.label ?? 'Striver A2Z Mapped Topics',
    weeklyQuota: baseMapping?.weeklyQuota ?? 8,
    groups,
    doneProblems,
    totalProblems,
    percent: totalProblems > 0 ? Math.round((doneProblems / totalProblems) * 100) : 0,
    nextUnsolved,
    primarySectionId,
    quizTopic,
  };
}
