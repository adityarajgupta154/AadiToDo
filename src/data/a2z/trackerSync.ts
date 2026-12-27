// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TR2X2UCXKB
import type { LeetCodeInput } from '@/lib/firestoreService';
import type { Difficulty, DsaStatus, LeetCodeQuestionDoc } from '@/types';
import { formatDateKey, parseLocalDate } from '@/utils/progress';
import { computeNextRevisionSchedule } from '@/utils/spacedRepetition';
import type { ResolvedA2zItemLinks } from './links';
import type { A2zDifficultyLevel, A2zItem, A2zProgressItemEntry } from './types';

const TIER_TO_DIFFICULTY: Record<A2zDifficultyLevel, Difficulty> = {
  Basic: 'Easy',
  Core: 'Medium',
  Pro: 'Hard',
};

export function extractLeetCodeSlugFromUrl(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/leetcode\.com\/problems\/([^/?#]+)/i);
  return match ? match[1].toLowerCase() : null;
}

export function normalizeProblemKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/^\d+\.\s*/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function resolveA2zTrackerDifficulty(
  item: Pick<A2zItem, 'level'>,
  resolved: Pick<ResolvedA2zItemLinks, 'leetcode'>
): { difficulty: Difficulty; estimated: boolean } {
  if (resolved.leetcode.difficulty) {
    return {
      difficulty: resolved.leetcode.difficulty,
      estimated: false,
    };
  }
  const difficulty: Difficulty = item.level ? TIER_TO_DIFFICULTY[item.level] : 'Medium';
  return {
    difficulty,
    estimated: true,
  };
}

/**
 * Finds an existing DSA Tracker entry matching an A2Z item by:
 * 1) `loggedQuestionId` stored on the A2Z entry
 * 2) Verified / overridden LeetCode problem slug
 * 3) Normalized problem title (or verified LeetCode title)
 * Ensures logging from A2Z never creates duplicate tracker entries.
 */
export function matchA2zToLeetcodeQuestion(
  item: Pick<A2zItem, 'id' | 'title'>,
  resolved: Pick<ResolvedA2zItemLinks, 'leetcode'>,
  questions: LeetCodeQuestionDoc[],
  progressEntry?: Pick<A2zProgressItemEntry, 'loggedQuestionId'>
): LeetCodeQuestionDoc | null {
  if (progressEntry?.loggedQuestionId) {
    const byId = questions.find((q) => q.id === progressEntry.loggedQuestionId);
    if (byId) return byId;
  }

  const targetSlug =
    resolved.leetcode.slug?.toLowerCase() ??
    (resolved.leetcode.mode !== 'search'
      ? extractLeetCodeSlugFromUrl(resolved.leetcode.href)
      : null);

  if (targetSlug) {
    const bySlug = questions.find((q) => extractLeetCodeSlugFromUrl(q.link) === targetSlug);
    if (bySlug) return bySlug;
  }

  const candidateKeys = new Set<string>([normalizeProblemKey(item.title)]);
  if (resolved.leetcode.verifiedTitle) {
    candidateKeys.add(normalizeProblemKey(resolved.leetcode.verifiedTitle));
  }

  for (const q of questions) {
    const key = normalizeProblemKey(q.title);
    if (key && candidateKeys.has(key)) {
      return q;
    }
  }

  return null;
}

export function buildTrackerInputFromA2z(params: {
  item: Pick<A2zItem, 'id' | 'title' | 'level'>;
  sectionTitle: string;
  resolved: ResolvedA2zItemLinks;
  status: DsaStatus;
  weekId: string;
  prevQuestion?: LeetCodeQuestionDoc | null;
  todayKey?: string;
}): LeetCodeInput & { estimatedDifficulty: boolean } {
  const { item, sectionTitle, resolved, status, weekId, prevQuestion } = params;
  const todayKey = params.todayKey ?? formatDateKey(new Date());
  const { difficulty, estimated } = resolveA2zTrackerDifficulty(item, resolved);

  const link =
    resolved.leetcode.mode === 'verified' || resolved.leetcode.mode === 'override'
      ? resolved.leetcode.href
      : prevQuestion?.link || resolved.tuf.href;

  const mergedTags = Array.from(
    new Set([...(prevQuestion?.topicTags ?? []), sectionTitle].filter(Boolean))
  );

  let approachNotes = prevQuestion?.approachNotes ?? '';
  if (estimated && !approachNotes.toLowerCase().includes('estimated')) {
    const noteLine = `[Difficulty estimated from Striver A2Z tier${item.level ? ` (${item.level})` : ''}]`;
    approachNotes = approachNotes ? `${approachNotes}\n${noteLine}` : noteLine;
  }

  const schedule =
    status === 'Stuck' || status === 'Revisit'
      ? computeNextRevisionSchedule(
          prevQuestion?.revisitIntervalDays,
          'hard',
          parseLocalDate(todayKey)
        )
      : null;

  return {
    title: prevQuestion?.title || resolved.leetcode.verifiedTitle || item.title,
    link,
    number: prevQuestion?.number,
    difficulty: prevQuestion?.difficulty ?? difficulty,
    topicTags: mergedTags,
    status,
    attempts:
      prevQuestion?.attempts && prevQuestion.attempts > 0
        ? prevQuestion.attempts
        : status === 'Stuck'
          ? 1
          : 1,
    timeTakenMin: prevQuestion?.timeTakenMin ?? 0,
    approachNotes,
    complexity: prevQuestion?.complexity ?? '',
    weekId: prevQuestion?.weekId || weekId,
    solvedAt: status === 'Solved' ? prevQuestion?.solvedAt || todayKey : prevQuestion?.solvedAt || '',
    revisitNextAt: status === 'Solved' ? null : schedule?.nextDateKey ?? null,
    revisitIntervalDays: status === 'Solved' ? undefined : schedule?.nextIntervalDays ?? 1,
    estimatedDifficulty: estimated,
  };
}

/**
 * Checks whether an un-ticked A2Z item is already marked Solved in the user's DSA tracker.
 */
export function findSolvedTrackerMatchForA2zItem(
  item: Pick<A2zItem, 'id' | 'title'>,
  resolved: Pick<ResolvedA2zItemLinks, 'leetcode'>,
  questions: LeetCodeQuestionDoc[],
  progressEntry?: Pick<A2zProgressItemEntry, 'done' | 'loggedQuestionId'>
): LeetCodeQuestionDoc | null {
  if (progressEntry?.done) return null;
  const match = matchA2zToLeetcodeQuestion(item, resolved, questions, progressEntry);
  if (match && match.status === 'Solved') {
    return match;
  }
  return null;
}

export function shouldAutoLogOnA2zTick(
  item: Pick<A2zItem, 'kind'>,
  resolved: Pick<ResolvedA2zItemLinks, 'leetcode'>,
  mode: 'ask' | 'always' | 'never' | undefined
): 'always' | 'ask' | 'skip' {
  if (item.kind !== 'problem') return 'skip';
  const hasVerifiedLc =
    resolved.leetcode.mode === 'verified' || resolved.leetcode.mode === 'override';
  if (!hasVerifiedLc) return 'skip';
  if (mode === 'always') return 'always';
  if (mode === 'never') return 'skip';
  return 'ask';
}
