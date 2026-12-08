import { useMemo } from 'react';
import { useBadges, useProjects, useRoadmapMetrics } from '@/hooks/useRoadmapData';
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
  const { projects } = useProjects();
  const { badges, badgesReady, recentlyUnlockedBadgeIds } = useBadges();

  const weeksDone = useMemo(
    () => Object.values(weekStatus).filter((status) => status === 'Done').length,
    [weekStatus]
  );

  const projectsDone = useMemo(
    () => projects.filter((p) => p.status === 'Done').length,
    [projects]
  );

  const stats: GamificationMetricsInput = useMemo(
    () => ({
      tasksDone: overall.done,
      dsaSolved: dsaSolvedCount,
      currentStreak: streaks.currentStreak,
      longestStreak: streaks.longestStreak,
      projectsDone,
      weeksDone,
    }),
    [dsaSolvedCount, overall.done, projectsDone, streaks.currentStreak, streaks.longestStreak, weeksDone]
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
