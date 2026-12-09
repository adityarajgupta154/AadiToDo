import { useMemo } from 'react';
import {
  useBadges,
  useLeetCode,
  useProjects,
  useQuizAttempts,
  useRewards,
  useRoadmapMetrics,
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
  const { questions } = useLeetCode();
  const rewards = useRewards();
  const { projects } = useProjects();
  const { badges, badgesReady, recentlyUnlockedBadgeIds } = useBadges();
  const quizAttempts = useQuizAttempts();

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

  const stats: GamificationMetricsInput = useMemo(
    () => ({
      tasksDone: overall.done,
      dsaSolved: dsaSolvedCount,
      dsaEasy: dsaCounts.easy,
      dsaMedium: dsaCounts.medium,
      dsaHard: dsaCounts.hard,
      bonusXp,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      projectsDone,
      weeksDone,
      quizPerfectCount: quizCounts.perfect,
      quizHighScoreCount: quizCounts.high,
    }),
    [
      bonusXp,
      dsaCounts.easy,
      dsaCounts.hard,
      dsaCounts.medium,
      dsaSolvedCount,
      overall.done,
      projectsDone,
      quizCounts.high,
      quizCounts.perfect,
      streaks.currentStreak,
      streaks.longestStreak,
      weeksDone,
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
