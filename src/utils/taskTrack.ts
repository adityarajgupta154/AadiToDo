// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LARI4YLO4J
import type { BadgeVariant } from '@/components/ui/Badge';
import type { TaskTrack } from '@/types';

export const VALID_TASK_TRACKS: readonly TaskTrack[] = [
  'java',
  'dsa',
  'python',
  'react',
  'ml',
  'ai',
  'devops',
  'general',
] as const;

export const TRACK_META: Record<TaskTrack, { label: string; badgeVariant: BadgeVariant }> = {
  java: { label: 'Java', badgeVariant: 'red' },
  dsa: { label: 'DSA', badgeVariant: 'info' },
  python: { label: 'Python', badgeVariant: 'gold' },
  react: { label: 'React', badgeVariant: 'info' },
  ml: { label: 'ML', badgeVariant: 'gold' },
  ai: { label: 'AI', badgeVariant: 'success' },
  devops: { label: 'DevOps', badgeVariant: 'default' },
  general: { label: 'Core', badgeVariant: 'default' },
};

export type TaskTrackFilter = 'all' | 'java' | 'dsa' | 'other';

export const CORE_TRACK_FILTER_OPTIONS: Array<{ id: 'all' | 'java' | 'dsa'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'java', label: 'Java' },
  { id: 'dsa', label: 'DSA' },
];

export function resolveTaskTrack(task: { track?: TaskTrack; title?: string; id?: string }): TaskTrack {
  if (task.track && (VALID_TASK_TRACKS as readonly string[]).includes(task.track)) {
    return task.track;
  }

  const t = (task.title ?? '').toLowerCase();
  if (/\bjava\b/.test(t)) return 'java';
  if (/\b(dsa|leetcode|big-o|linked list|stack|queue|binary search|trees|bst|dp|graph|backtracking|trie|heap)\b/.test(t)) {
    return 'dsa';
  }
  if (/\bpython\b/.test(t)) return 'python';
  if (/\breact\b/.test(t) || /\bjsx\b/.test(t)) return 'react';
  if (/\b(numpy|pandas|regression|classification|forest|clustering|knn|sklearn|scikit|ml|stats|eda|fastapi)\b/.test(t)) {
    return 'ml';
  }
  if (/\b(genai|llm|transformer|embedding|vector|rag|prompt|agent|workflow)\b/.test(t)) {
    return 'ai';
  }
  if (/\b(docker|deploy|ci\/cd|cloud)\b/.test(t)) return 'devops';
  return 'general';
}
