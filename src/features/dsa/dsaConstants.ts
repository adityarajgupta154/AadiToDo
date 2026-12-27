// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PA3EZDI2MJ
import type { Difficulty, DsaStatus, LeetCodeQuestionDoc } from '@/types';
import { formatDateKey } from '@/utils/progress';

export const DSA_TOPIC_TAGS = [
  'Array',
  'String',
  'Hash Map',
  'Two Pointers',
  'Sliding Window',
  'Linked List',
  'Stack',
  'Queue',
  'Binary Search',
  'Tree',
  'BST',
  'Graph',
  'DP',
  'Recursion',
  'Backtracking',
  'Greedy',
  'Heap',
  'Trie',
  'Bit Manipulation',
  'Math',
] as const;

export const DIFFICULTY_BADGE: Record<Difficulty, 'success' | 'gold' | 'danger'> = {
  Easy: 'success',
  Medium: 'gold',
  Hard: 'danger',
};

export const DSA_STATUS_BADGE: Record<DsaStatus, 'success' | 'warning' | 'danger'> = {
  Solved: 'success',
  Revisit: 'warning',
  Stuck: 'danger',
};

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildDsaCsv(questions: LeetCodeQuestionDoc[]): string {
  const headers = [
    'Number',
    'Title',
    'Difficulty',
    'Status',
    'Topic Tags',
    'Attempts',
    'Time Taken (min)',
    'Complexity',
    'Week',
    'Solved Date',
    'Link',
    'Approach Notes',
  ];

  const rows = questions.map((q) => [
    q.number ?? '',
    q.title,
    q.difficulty,
    q.status,
    q.topicTags.join('; '),
    q.attempts,
    q.timeTakenMin,
    q.complexity,
    q.weekId.toUpperCase(),
    q.solvedAt,
    q.link,
    q.approachNotes,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function downloadDsaCsv(questions: LeetCodeQuestionDoc[]): void {
  const csv = buildDsaCsv(questions);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dsa-tracker-${formatDateKey(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
