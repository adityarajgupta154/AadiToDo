// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WRZ3ALYGXZ
export interface GamificationMetricsInput {
  tasksDone: number;
  dsaSolved: number;
  dsaEasy?: number;
  dsaMedium?: number;
  dsaHard?: number;
  a2zXp?: number;
  bonusXp?: number;
  currentStreak: number;
  longestStreak: number;
  projectsDone: number;
  weeksDone: number;
  quizPerfectCount?: number;
  quizHighScoreCount?: number;
}

export interface LevelTier {
  level: number;
  name: string;
  minXp: number;
  badgeColor: string;
}

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, name: 'Rookie', minXp: 0, badgeColor: '#64748B' },
  { level: 2, name: 'Coder', minXp: 250, badgeColor: '#3B82F6' },
  { level: 3, name: 'Builder', minXp: 750, badgeColor: '#F59E0B' },
  { level: 4, name: 'Engineer', minXp: 1750, badgeColor: '#7C3AED' },
  { level: 5, name: 'AI Hero', minXp: 3500, badgeColor: '#D7263D' },
  { level: 6, name: 'Legend', minXp: 5500, badgeColor: '#0EA5C6' },
  { level: 7, name: 'Grandmaster', minXp: 8000, badgeColor: '#EC4899' },
];

export function getCurrentWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export interface XpStats {
  totalXp: number;
  level: number;
  levelName: string;
  badgeColor: string;
  nextLevelName: string | null;
  nextLevelXp: number | null;
  currentLevelMinXp: number;
  progressPercent: number;
  xpToNext: number;
}

export function calculateXpStats(input: GamificationMetricsInput): XpStats {
  const streakDays = Math.max(input.currentStreak, input.longestStreak);
  const hasDsaSplit =
    typeof input.dsaEasy === 'number' ||
    typeof input.dsaMedium === 'number' ||
    typeof input.dsaHard === 'number';
  const dsaXp = hasDsaSplit
    ? (input.dsaEasy ?? 0) * 20 + (input.dsaMedium ?? 0) * 40 + (input.dsaHard ?? 0) * 65
    : input.dsaSolved * 30;
  const totalXp = Math.max(
    0,
    input.tasksDone * 25 +
      dsaXp +
      (input.a2zXp ?? 0) +
      streakDays * 15 +
      input.projectsDone * 100 +
      input.weeksDone * 75 +
      (input.bonusXp ?? 0)
  );

  let tierIdx = 0;
  for (let i = 0; i < LEVEL_TIERS.length; i += 1) {
    if (totalXp >= LEVEL_TIERS[i].minXp) {
      tierIdx = i;
    }
  }

  const current = LEVEL_TIERS[tierIdx];
  const next = LEVEL_TIERS[tierIdx + 1] ?? null;

  if (!next) {
    return {
      totalXp,
      level: current.level,
      levelName: current.name,
      badgeColor: current.badgeColor,
      nextLevelName: null,
      nextLevelXp: null,
      currentLevelMinXp: current.minXp,
      progressPercent: 100,
      xpToNext: 0,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const gainedInLevel = totalXp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gainedInLevel / span) * 100)));

  return {
    totalXp,
    level: current.level,
    levelName: current.name,
    badgeColor: current.badgeColor,
    nextLevelName: next.name,
    nextLevelXp: next.minXp,
    currentLevelMinXp: current.minXp,
    progressPercent,
    xpToNext: Math.max(0, next.minXp - totalXp),
  };
}

export type AchievementTone = 'red' | 'gold' | 'blue' | 'purple' | 'green' | 'cyan';

export interface AchievementDefinition {
  id: string;
  title: string;
  subtitle: string;
  requirementText: string;
  tone: AchievementTone;
  symbol: 'check' | 'bolt' | 'trophy' | 'star' | 'code' | 'flame' | 'rocket' | 'crown';
  check: (stats: GamificationMetricsInput) => boolean;
}

export const BADGE_CATALOG: AchievementDefinition[] = [
  {
    id: 'first-tick',
    title: 'First Tick',
    subtitle: 'Pehla kadam done!',
    requirementText: 'Complete 1 roadmap task',
    tone: 'red',
    symbol: 'check',
    check: (s) => s.tasksDone >= 1,
  },
  {
    id: 'momentum-10',
    title: 'Momentum 10',
    subtitle: 'Speed pakad li bhai!',
    requirementText: 'Complete 10 roadmap tasks',
    tone: 'blue',
    symbol: 'bolt',
    check: (s) => s.tasksDone >= 10,
  },
  {
    id: 'week-warrior',
    title: 'Week Warrior',
    subtitle: 'Poora week crush!',
    requirementText: 'Finish 1 full week',
    tone: 'gold',
    symbol: 'trophy',
    check: (s) => s.weeksDone >= 1,
  },
  {
    id: 'halfway-hero',
    title: 'Halfway Hero',
    subtitle: 'Aadha raasta paar!',
    requirementText: 'Finish 12 roadmap weeks',
    tone: 'purple',
    symbol: 'star',
    check: (s) => s.weeksDone >= 12,
  },
  {
    id: 'dsa-starter',
    title: 'Algorithm Rookie',
    subtitle: 'Logic engine ON!',
    requirementText: 'Solve 5 DSA problems',
    tone: 'cyan',
    symbol: 'code',
    check: (s) => s.dsaSolved >= 5,
  },
  {
    id: 'dsa-30',
    title: '30 DSA Solved',
    subtitle: 'Coding beast mode!',
    requirementText: 'Solve 30 DSA problems',
    tone: 'red',
    symbol: 'code',
    check: (s) => s.dsaSolved >= 30,
  },
  {
    id: 'dsa-100',
    title: 'DSA Centurion',
    subtitle: '100+ problems cracked!',
    requirementText: 'Solve 100 DSA problems',
    tone: 'purple',
    symbol: 'crown',
    check: (s) => s.dsaSolved >= 100,
  },
  {
    id: 'streak-3',
    title: '3-Day Spark',
    subtitle: 'Hat-trick consistency!',
    requirementText: 'Hit a 3-day study streak',
    tone: 'gold',
    symbol: 'flame',
    check: (s) => Math.max(s.currentStreak, s.longestStreak) >= 3,
  },
  {
    id: 'streak-7',
    title: '7-Day Streak',
    subtitle: 'Poore hafte aag lagayi!',
    requirementText: 'Hit a 7-day study streak',
    tone: 'red',
    symbol: 'flame',
    check: (s) => Math.max(s.currentStreak, s.longestStreak) >= 7,
  },
  {
    id: 'project-shipped',
    title: 'Project Shipped',
    subtitle: 'Real product build live!',
    requirementText: 'Complete 1 portfolio project',
    tone: 'green',
    symbol: 'rocket',
    check: (s) => s.projectsDone >= 1,
  },
  {
    id: 'perfect-5',
    title: 'Perfect 5',
    subtitle: 'Ek bhi galat nahi — 5/5!',
    requirementText: 'Score 5/5 on a Topic Quiz',
    tone: 'gold',
    symbol: 'star',
    check: (s) => (s.quizPerfectCount ?? 0) >= 1,
  },
  {
    id: 'quiz-master',
    title: 'Quiz Master',
    subtitle: '10 topics pe pakad tight!',
    requirementText: 'Score 4/5 or higher on 10 Topic Quizzes',
    tone: 'purple',
    symbol: 'crown',
    check: (s) => (s.quizHighScoreCount ?? 0) >= 10,
  },
];

export function evaluateMissingBadges(
  stats: GamificationMetricsInput,
  earnedIds: Set<string>
): AchievementDefinition[] {
  return BADGE_CATALOG.filter((badge) => !earnedIds.has(badge.id) && badge.check(stats));
}

export function buildDemoXpStats(totalTasks = 24, dsa = 30, streak = 7): XpStats {
  return calculateXpStats({
    tasksDone: totalTasks,
    dsaSolved: dsa,
    currentStreak: streak,
    longestStreak: streak,
    projectsDone: 1,
    weeksDone: 4,
  });
}
