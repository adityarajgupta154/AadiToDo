// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JZPFO75OBI
import { useEffect, useMemo, useState } from 'react';
import { formatYmd } from '@/utils/dateYmd';
import { useA2zStore } from '@/features/a2z/a2zProgressStore';
import { useA2zCustomStore } from '@/features/a2z/a2zCustomStore';
import type { A2zDifficultyLevel } from '@/data/a2z/types';
import {
  useBadges,
  useLeetCode,
  useProjects,
  useQuizAttempts,
  useRewards,
  useRoadmapMetrics,
  useTasks,
} from '@/hooks/useRoadmapData';
import type { EarnedBadgeDoc } from '@/types';
import {
  BADGE_CATALOG,
  calculateXpStats,
  type GamificationMetricsInput,
  type XpStats,
} from '@/utils/gamification';

export interface GamificationSummary {
  loading: boolean;
  badgesReady: boolean;
  stats: GamificationMetricsInput;
  xp: XpStats;
  earnedById: Record<string, EarnedBadgeDoc>;
  unlockedCount: number;
  totalCount: number;
  recentlyUnlockedBadgeIds: string[];
}

export function useGamificationStats(): GamificationSummary {
  const { loading, overall, dsaSolvedCount, streaks, weekStatus } = useRoadmapMetrics();
  const { tasks } = useTasks();
  const { questions } = useLeetCode();
  const rewards = useRewards();
  const { projects } = useProjects();
  const { badges, badgesReady, recentlyUnlockedBadgeIds } = useBadges();
  const quizAttempts = useQuizAttempts();
  const preCompletedCount = useMemo(
    () => tasks.filter((t) => t.done && t.preCompleted).length,
    [tasks]
  );
  const xpEligibleTasksDone = Math.max(0, overall.done - preCompletedCount);
  const a2zProgressBySection = useA2zStore((s) => s.progressBySection);
  const a2zCustomBySection = useA2zCustomStore((s) => s.customBySection);
  const [a2zLevelMap, setA2zLevelMap] = useState<Map<string, A2zDifficultyLevel | undefined> | null>(null);

  const hasA2zTicks = useMemo(
    () =>
      Object.values(a2zProgressBySection).some((doc) =>
        Object.values(doc?.items ?? {}).some((e) => Boolean(e?.done))
      ),
    [a2zProgressBySection]
  );

  // Lazy-load A2Z item tier lookup ONLY if user has ticked A2Z items (keeps app shell light)
  useEffect(() => {
    if (!hasA2zTicks || a2zLevelMap) return;
    let cancelled = false;
    void import('@/data/a2z/sheet').then(({ A2Z_SHEET }) => {
      if (cancelled) return;
      const map = new Map<string, A2zDifficultyLevel | undefined>();
      for (const sec of A2Z_SHEET.sections) {
        for (const grp of sec.groups) {
          for (const item of grp.items) {
            map.set(item.id, item.level);
          }
        }
      }
      setA2zLevelMap(map);
    });
    return () => {
      cancelled = true;
    };
  }, [a2zLevelMap, hasA2zTicks]);

  const quizCounts = useMemo(() => {
    let perfect = 0;
    let high = 0;
    for (const a of quizAttempts) {
      if (a.total === 5 && a.score === 5) perfect += 1;
      if (a.total === 5 && a.score >= 4) high += 1;
    }
    return { perfect, high };
  }, [quizAttempts]);

  const weeksDone = useMemo(
    () => Object.values(weekStatus).filter((status) => status === 'Done').length,
    [weekStatus]
  );

  const projectsDone = useMemo(
    () => projects.filter((p) => p.status === 'Done').length,
    [projects]
  );

  const dsaCounts = useMemo(() => {
    let easy = 0;
    let medium = 0;
    let hard = 0;
    for (const q of questions) {
      if (q.status !== 'Solved') continue;
      if (q.difficulty === 'Easy') easy += 1;
      else if (q.difficulty === 'Medium') medium += 1;
      else hard += 1;
    }
    return { easy, medium, hard };
  }, [questions]);

  const bonusXp = rewards?.bonusXp ?? 0;

  const a2zXp = useMemo(() => {
    const solvedTrackerIds = new Set(
      questions.filter((q) => q.status === 'Solved').map((q) => q.id)
    );
    const byDay = new Map<string, number>();
    let undatedXp = 0;

    if (hasA2zTicks && a2zLevelMap) {
      for (const secDoc of Object.values(a2zProgressBySection)) {
        if (!secDoc?.items) continue;
        for (const [id, entry] of Object.entries(secDoc.items)) {
          if (!entry?.done) continue;
          // Skip items already logged/solved in DSA Tracker so XP is never double-counted
          if (entry.loggedQuestionId && solvedTrackerIds.has(entry.loggedQuestionId)) continue;
          const lvl = a2zLevelMap.get(id);
          const itemXp = lvl === 'Pro' ? 20 : lvl === 'Core' ? 10 : 5;
          let dateKey = 'undated';
          if (typeof entry.doneAt === 'string') {
            const parsed = new Date(entry.doneAt);
            if (!Number.isNaN(parsed.getTime())) dateKey = formatYmd(parsed);
          }
          if (dateKey === 'undated') {
            undatedXp += itemXp;
          } else {
            byDay.set(dateKey, Math.min(120, (byDay.get(dateKey) ?? 0) + itemXp));
          }
        }
      }
    }

    // Custom A2Z problems share the exact same 120 XP/day cap & skip tracker-linked duplicates
    for (const secDoc of Object.values(a2zCustomBySection)) {
      if (!secDoc?.items) continue;
      for (const item of Object.values(secDoc.items)) {
        if (!item?.done) continue;
        if (item.loggedQuestionId && solvedTrackerIds.has(item.loggedQuestionId)) continue;
        const itemXp = item.level === 'Hard' ? 20 : item.level === 'Medium' ? 10 : 5;
        let dateKey = 'undated';
        if (item.solvedOn && /^\d{4}-\d{2}-\d{2}$/.test(item.solvedOn)) {
          dateKey = item.solvedOn;
        } else if (typeof item.doneAt === 'string') {
          const parsed = new Date(item.doneAt);
          if (!Number.isNaN(parsed.getTime())) dateKey = formatYmd(parsed);
        }
        if (dateKey === 'undated') {
          undatedXp += itemXp;
        } else {
          byDay.set(dateKey, Math.min(120, (byDay.get(dateKey) ?? 0) + itemXp));
        }
      }
    }

    let total = Math.min(120, undatedXp);
    for (const dayXp of byDay.values()) total += dayXp;
    return total;
  }, [a2zCustomBySection, a2zLevelMap, a2zProgressBySection, hasA2zTicks, questions]);

  const stats: GamificationMetricsInput = useMemo(
    () => ({
      tasksDone: xpEligibleTasksDone,
      dsaSolved: dsaSolvedCount,
      dsaEasy: dsaCounts.easy,
      dsaMedium: dsaCounts.medium,
      dsaHard: dsaCounts.hard,
      a2zXp,
      bonusXp,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      projectsDone,
      weeksDone,
      quizPerfectCount: quizCounts.perfect,
      quizHighScoreCount: quizCounts.high,
    }),
    [
      a2zXp,
      bonusXp,
      dsaCounts.easy,
      dsaCounts.hard,
      dsaCounts.medium,
      dsaSolvedCount,
      projectsDone,
      quizCounts.high,
      quizCounts.perfect,
      streaks.currentStreak,
      streaks.longestStreak,
      weeksDone,
      xpEligibleTasksDone,
    ]
  );

  const xp = useMemo(() => calculateXpStats(stats), [stats]);

  const earnedById = useMemo(() => {
    const map: Record<string, EarnedBadgeDoc> = {};
    for (const b of badges) {
      map[b.badgeId] = b;
    }
    return map;
  }, [badges]);

  const unlockedCount = useMemo(
    () => BADGE_CATALOG.filter((def) => Boolean(earnedById[def.id]) || def.check(stats)).length,
    [earnedById, stats]
  );

  return {
    loading,
    badgesReady,
    stats,
    xp,
    earnedById,
    unlockedCount,
    totalCount: BADGE_CATALOG.length,
    recentlyUnlockedBadgeIds,
  };
}
