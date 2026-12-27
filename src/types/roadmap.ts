// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AJHD4FYGG6
import type { MonthNumber } from '@/components/ui/monthThemes';

export type { MonthNumber };

export type TaskType = 'study' | 'practice' | 'build' | 'revise';
export type TaskTrack =
  | 'java'
  | 'dsa'
  | 'python'
  | 'react'
  | 'ml'
  | 'ai'
  | 'devops'
  | 'general';
export type WeekStatus = 'Upcoming' | 'In Progress' | 'Done' | 'Late';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type DsaStatus = 'Solved' | 'Revisit' | 'Stuck';
export type ProjectStatus = 'Not Started' | 'In Progress' | 'Done';
export type ThemeMode = 'light' | 'dark';
export type AnimationPreference = 'auto' | 'full' | 'lite' | 'off';

export type AccentTheme = 'hero-red' | 'ocean-blue' | 'forest-green' | 'purple-galaxy';

export type MascotOutfit = 'classic' | 'cyber-visor' | 'golden-cape' | 'galaxy-suit';

export interface DailyQuestItem {
  id: string;
  title: string;
  kind: 'tasks' | 'dsa' | 'study_minutes' | 'a2z';
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
}

export interface DailyQuestsDoc {
  id: string; // yyyy-MM-dd
  dateKey: string;
  quests: DailyQuestItem[];
  bonusChestClaimed: boolean;
  updatedAt: string;
}

export interface FocusSessionDoc {
  id: string;
  taskId?: string | null;
  taskTitle?: string | null;
  mode: '25/5' | '50/10' | 'custom';
  focusMinutes: number;
  breakMinutes: number;
  ambientSound: 'none' | 'rain' | 'lofi' | 'white-noise';
  completedAt: string;
  xpEarned: number;
}

export interface RewardsProfileDoc {
  id: string;
  bonusXp: number;
  freezeTokens: number;
  freezeWeekKey: string;
  frozenDateKeys: string[];
  unlockedOutfits: MascotOutfit[];
  lastCelebratedLevel: number;
  updatedAt: string;
}

export interface SoundAndThemePreferencesDoc {
  accentTheme: AccentTheme;
  mascotOutfit: MascotOutfit;
  soundPackEnabled: boolean;
  soundPackVolume: number;
  hapticsEnabled: boolean;
  quizCountsForStreak?: boolean;
  quizExplanationStyle?: 'hinglish' | 'english';
  handwrittenAccents?: boolean;
}

export interface SeedTask {
  id: string;
  weekId: string;
  title: string;
  type: TaskType;
  estMinutes: number;
  order: number;
  track?: TaskTrack;
  resourceLink?: string;
  lectureNo?: number;
  durationMin?: number;
  source?: 'codehelp-java';
  preCompleted?: boolean;
  a2zSection?: string;
  quizTopic?: string;
}

export interface SeedWeek {
  id: string;
  index: number; // 1..24
  month: MonthNumber;
  title: string;
  theme: string;
  summary: string;
  dsaTargetCount?: number;
}

export interface SeedMonth {
  month: MonthNumber;
  title: string;
  weeksRange: string;
  weekIds: string[];
  theme: string;
  colourName: string;
  emoji: string;
  targetText: string;
  dsaTargetCumulative?: number;
  projectTargetCount?: number;
  highlights: Array<{ title: string; subtitle?: string }>;
}

export interface TimetableEntry {
  day: string;
  shortDay: string;
  focus: string;
  hours: number;
}

export interface SeedProject {
  id: string;
  order: number;
  name: string;
  description: string;
  techUsed: string[];
  month: MonthNumber;
  defaultMilestones: string[];
}

export interface SeedResource {
  id: string;
  category: string;
  title: string;
  url: string;
}

export interface GoalStripItem {
  id: 'goal' | 'direction' | 'stack' | 'vision';
  label: string;
  primary: string;
  secondary?: string;
}

export interface HeaderTexts {
  eyebrow: string;
  titlePrefix: string;
  titleRest: string;
  tagline: string;
  quote: string[];
  ribbonTitle: string;
  footerLine1: string;
  footerLine2: string;
}

export type StreakSoundMode = 'shuffle_daily' | 'random' | 'fixed';

export interface StreakNotificationSettings {
  enabled: boolean;
  playSound: boolean;
  showReport: boolean;
  warnAfterTime: string; // HH:mm 24h local time, e.g. "21:00"
  volume: number; // 0..1
  browserNotify: boolean;
  soundMode?: StreakSoundMode;
  selectedSoundId?: string;
  snoozeDate?: string | null; // yyyy-MM-dd
  snoozedUntil?: number | null; // epoch ms
}

// Firestore document schemas (PRD Section 9)
export interface UserProfile {
  displayName: string;
  email: string;
  startDate: string; // yyyy-MM-dd
  dailyTargetHours: number;
  createdAt: string;
  theme: ThemeMode;
  lastBriefingDate?: string; // yyyy-MM-dd
  showDailyBriefing?: boolean;
  animationLevel?: AnimationPreference;
  accentTheme?: AccentTheme;
  mascotOutfit?: MascotOutfit;
  roadmapVersion?: number;
  notificationSettings?: StreakNotificationSettings;
}

export interface RoadmapWeekDoc {
  id: string; // w1..w24
  index: number;
  month: MonthNumber;
  title: string;
  theme: string;
  startDate: string;
  endDate: string;
  status: WeekStatus;
  reflection: string;
}

export interface RoadmapTaskDoc {
  id: string;
  weekId: string;
  title: string;
  type: TaskType;
  estMinutes: number;
  order: number;
  done: boolean;
  completedAt: string | null;
  notes: string;
  timeSpentMin: number;
  resourceLink: string;
  track?: TaskTrack;
  legacy?: boolean;
  preCompleted?: boolean;
  lectureNo?: number;
  durationMin?: number;
  source?: 'codehelp-java';
  a2zSection?: string;
  quizTopic?: string;
  isCustom?: boolean;
  userEdited?: boolean;
  plannedForDate?: string | null; // yyyy-MM-dd when pinned for today
  revisitNextAt?: string | null; // yyyy-MM-dd spaced revision date
  revisitIntervalDays?: number;
}

export interface LeetCodeQuestionDoc {
  id: string;
  title: string;
  link: string;
  number?: number;
  difficulty: Difficulty;
  topicTags: string[];
  status: DsaStatus;
  attempts: number;
  timeTakenMin: number;
  approachNotes: string;
  complexity: string;
  weekId: string;
  solvedAt: string; // yyyy-MM-dd
  createdAt: string;
  revisitNextAt?: string | null; // yyyy-MM-dd spaced revision date
  revisitIntervalDays?: number;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectDoc {
  id: string;
  name: string;
  description: string;
  techUsed: string[];
  githubLink: string;
  liveLink: string;
  status: ProjectStatus;
  milestones: ProjectMilestone[];
  month: MonthNumber;
}

export interface StudyLogDoc {
  date: string; // yyyy-MM-dd
  hoursStudied: number;
  plannedHours?: number;
  focusArea: string;
  topicsDone: string[];
  mood?: string;
  note: string;
}

export interface ResourceDoc {
  id: string;
  category: string;
  title: string;
  url: string;
}

export interface EarnedBadgeDoc {
  id: string;
  badgeId: string;
  title: string;
  unlockedAt: string;
}
