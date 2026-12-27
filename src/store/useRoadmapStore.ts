// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-U5OY6O5V6U
import { create } from 'zustand';
import type {
  DailyQuestsDoc,
  EarnedBadgeDoc,
  FocusSessionDoc,
  LeetCodeQuestionDoc,
  ProjectDoc,
  QuizAttemptDoc,
  QuizTopicStatsDoc,
  QuizUsageDoc,
  ResourceDoc,
  RewardsProfileDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  SoundAndThemePreferencesDoc,
  StudyLogDoc,
} from '@/types';
import type { QuizLanguage } from '@/data/quizBank/types';
import type { StreakStatusKind } from '@/utils/streakNotifications';

export interface QuizModalPreselect {
  language?: QuizLanguage;
  topicId?: string;
  startMode?: 'pick' | 'revise-wrong';
}

export interface A2zAddModalPreselect {
  sectionId?: string;
  groupId?: string;
  mode?: 'single' | 'bulk' | 'edit' | 'move';
  editItemId?: string;
  editSectionId?: string;
  initialUrl?: string;
}

export interface ActiveFocusTimerState {
  endTimestamp: number | null;
  pausedRemainingMs: number | null;
  phase: 'focus' | 'break';
  mode: '25/5' | '50/10' | 'custom';
  focusMinutes: number;
  breakMinutes: number;
  taskId: string | null;
  taskTitle: string | null;
  ambientSound: 'none' | 'rain' | 'lofi' | 'white-noise';
}

interface RoadmapState {
  weeks: RoadmapWeekDoc[];
  tasks: RoadmapTaskDoc[];
  leetcode: LeetCodeQuestionDoc[];
  projects: ProjectDoc[];
  logs: StudyLogDoc[];
  resources: ResourceDoc[];
  badges: EarnedBadgeDoc[];
  badgesReady: boolean;
  recentlyUnlockedBadgeIds: string[];
  todayQuests: DailyQuestsDoc | null;
  rewards: RewardsProfileDoc | null;
  focusSessions: FocusSessionDoc[];
  quizAttempts: QuizAttemptDoc[];
  quizStats: Record<string, QuizTopicStatsDoc>;
  quizUsage: QuizUsageDoc | null;
  preferences: SoundAndThemePreferencesDoc;
  loading: boolean;
  seeding: boolean;
  error: string | null;
  syncedUid: string | null;
  previewRevisionBanner: boolean;
  briefingOpen: boolean;
  focusModalOpen: boolean;
  weeklyStoryOpen: boolean;
  practiceModalOpen: boolean;
  practiceModalTopic: string;
  quizModalOpen: boolean;
  quizPreselect: QuizModalPreselect | null;
  a2zAddModalOpen: boolean;
  a2zAddPreselect: A2zAddModalPreselect | null;
  commandPaletteOpen: boolean;
  shortcutsModalOpen: boolean;
  notificationPanelOpen: boolean;
  simulatedStreakStatus: StreakStatusKind | null;
  enableSoundPromptDismissed: boolean;
  autoAlertDismissedForStatus: string | null;
  notificationNowTick: number;
  pendingStreakTaskPraise: boolean;
  focusTimerStartedAt: number | null;
  focusTimerTargetHours: number;
  whatsNewBannerVersion: number | null;
  pomodoro: ActiveFocusTimerState;

  setWeeks: (weeks: RoadmapWeekDoc[]) => void;
  setTasks: (tasks: RoadmapTaskDoc[]) => void;
  setLeetcode: (leetcode: LeetCodeQuestionDoc[]) => void;
  setProjects: (projects: ProjectDoc[]) => void;
  setLogs: (logs: StudyLogDoc[]) => void;
  setResources: (resources: ResourceDoc[]) => void;
  setBadges: (badges: EarnedBadgeDoc[]) => void;
  setTodayQuests: (quests: DailyQuestsDoc | null) => void;
  setRewards: (rewards: RewardsProfileDoc | null) => void;
  setFocusSessions: (sessions: FocusSessionDoc[]) => void;
  setQuizAttempts: (attempts: QuizAttemptDoc[]) => void;
  setQuizStats: (stats: Record<string, QuizTopicStatsDoc>) => void;
  setQuizUsage: (usage: QuizUsageDoc | null) => void;
  setPreferences: (prefs: Partial<SoundAndThemePreferencesDoc>) => void;
  markRecentlyUnlockedBadges: (ids: string[]) => void;
  setLoading: (loading: boolean) => void;
  setSeeding: (seeding: boolean) => void;
  setError: (error: string | null) => void;
  setSyncedUid: (uid: string | null) => void;
  setPreviewRevisionBanner: (preview: boolean) => void;
  setBriefingOpen: (open: boolean) => void;
  setFocusModalOpen: (open: boolean) => void;
  setWeeklyStoryOpen: (open: boolean) => void;
  openFocusWithTask: (task?: { id: string; title: string } | null) => void;
  setPomodoroState: (patch: Partial<ActiveFocusTimerState>) => void;
  openPracticeFinder: (topic?: string) => void;
  closePracticeFinder: () => void;
  openTopicQuiz: (preselect?: QuizModalPreselect | null) => void;
  closeTopicQuiz: () => void;
  openA2zAddModal: (preselect?: A2zAddModalPreselect | null) => void;
  closeA2zAddModal: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  setNotificationPanelOpen: (open: boolean) => void;
  setSimulatedStreakStatus: (status: StreakStatusKind | null) => void;
  dismissEnableSoundPrompt: () => void;
  dismissAutoAlert: (key: string) => void;
  bumpNotificationNowTick: () => void;
  setPendingStreakTaskPraise: (pending: boolean) => void;
  startFocusTimer: (targetHours: number) => void;
  stopFocusTimer: () => void;
  setWhatsNewBannerVersion: (version: number | null) => void;
  reset: () => void;
}

const POMODORO_STORAGE_KEY = 'ai-roadmap-pomodoro-v1';

const DEFAULT_PREFERENCES: SoundAndThemePreferencesDoc = {
  accentTheme: 'hero-red',
  mascotOutfit: 'classic',
  soundPackEnabled: true,
  soundPackVolume: 0.5,
  hapticsEnabled: true,
  quizCountsForStreak: true,
  quizExplanationStyle: 'hinglish',
};

const DEFAULT_POMODORO: ActiveFocusTimerState = {
  endTimestamp: null,
  pausedRemainingMs: null,
  phase: 'focus',
  mode: '25/5',
  focusMinutes: 25,
  breakMinutes: 5,
  taskId: null,
  taskTitle: null,
  ambientSound: 'none',
};

function loadPersistedPomodoro(): ActiveFocusTimerState {
  if (typeof window === 'undefined') return DEFAULT_POMODORO;
  try {
    const raw = window.localStorage.getItem(POMODORO_STORAGE_KEY);
    if (!raw) return DEFAULT_POMODORO;
    const parsed = JSON.parse(raw) as Partial<ActiveFocusTimerState>;
    return { ...DEFAULT_POMODORO, ...parsed };
  } catch {
    return DEFAULT_POMODORO;
  }
}

function persistPomodoro(next: ActiveFocusTimerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

const INITIAL_STATE = {
  weeks: [] as RoadmapWeekDoc[],
  tasks: [] as RoadmapTaskDoc[],
  leetcode: [] as LeetCodeQuestionDoc[],
  projects: [] as ProjectDoc[],
  logs: [] as StudyLogDoc[],
  resources: [] as ResourceDoc[],
  badges: [] as EarnedBadgeDoc[],
  badgesReady: false,
  recentlyUnlockedBadgeIds: [] as string[],
  todayQuests: null as DailyQuestsDoc | null,
  rewards: null as RewardsProfileDoc | null,
  focusSessions: [] as FocusSessionDoc[],
  quizAttempts: [] as QuizAttemptDoc[],
  quizStats: {} as Record<string, QuizTopicStatsDoc>,
  quizUsage: null as QuizUsageDoc | null,
  preferences: DEFAULT_PREFERENCES,
  loading: true,
  seeding: false,
  error: null as string | null,
  syncedUid: null as string | null,
  previewRevisionBanner: false,
  briefingOpen: false,
  focusModalOpen: false,
  weeklyStoryOpen: false,
  practiceModalOpen: false,
  practiceModalTopic: 'Array',
  quizModalOpen: false,
  quizPreselect: null as QuizModalPreselect | null,
  a2zAddModalOpen: false,
  a2zAddPreselect: null as A2zAddModalPreselect | null,
  commandPaletteOpen: false,
  shortcutsModalOpen: false,
  notificationPanelOpen: false,
  simulatedStreakStatus: null as StreakStatusKind | null,
  enableSoundPromptDismissed: false,
  autoAlertDismissedForStatus: null as string | null,
  notificationNowTick: Date.now(),
  pendingStreakTaskPraise: false,
  focusTimerStartedAt: null as number | null,
  focusTimerTargetHours: 3.5,
  whatsNewBannerVersion: null as number | null,
  pomodoro: loadPersistedPomodoro(),
};

export const useRoadmapStore = create<RoadmapState>((set) => ({
  ...INITIAL_STATE,
  setWeeks: (weeks) => set({ weeks }),
  setTasks: (tasks) => set({ tasks }),
  setLeetcode: (leetcode) => set({ leetcode }),
  setProjects: (projects) => set({ projects }),
  setLogs: (logs) => set({ logs }),
  setResources: (resources) => set({ resources }),
  setBadges: (badges) => set({ badges, badgesReady: true }),
  setTodayQuests: (todayQuests) => set({ todayQuests }),
  setRewards: (rewards) => set({ rewards }),
  setFocusSessions: (focusSessions) => set({ focusSessions }),
  setQuizAttempts: (quizAttempts) => set({ quizAttempts }),
  setQuizStats: (quizStats) => set({ quizStats }),
  setQuizUsage: (quizUsage) => set({ quizUsage }),
  setPreferences: (patch) =>
    set((s) => ({ preferences: { ...s.preferences, ...patch } })),
  markRecentlyUnlockedBadges: (ids) =>
    set((s) => ({
      recentlyUnlockedBadgeIds: Array.from(new Set([...s.recentlyUnlockedBadgeIds, ...ids])),
    })),
  setLoading: (loading) => set({ loading }),
  setSeeding: (seeding) => set({ seeding }),
  setError: (error) => set({ error }),
  setSyncedUid: (syncedUid) => set({ syncedUid }),
  setPreviewRevisionBanner: (previewRevisionBanner) => set({ previewRevisionBanner }),
  setBriefingOpen: (briefingOpen) => set({ briefingOpen }),
  setFocusModalOpen: (focusModalOpen) => set({ focusModalOpen }),
  setWeeklyStoryOpen: (weeklyStoryOpen) => set({ weeklyStoryOpen }),
  openFocusWithTask: (task) =>
    set((s) => {
      const next: ActiveFocusTimerState = {
        ...s.pomodoro,
        taskId: task?.id ?? null,
        taskTitle: task?.title ?? null,
      };
      persistPomodoro(next);
      return { pomodoro: next, focusModalOpen: true };
    }),
  setPomodoroState: (patch) =>
    set((s) => {
      const next = { ...s.pomodoro, ...patch };
      persistPomodoro(next);
      return { pomodoro: next };
    }),
  openPracticeFinder: (topic) =>
    set((s) => ({
      practiceModalOpen: true,
      practiceModalTopic: topic?.trim() || s.practiceModalTopic || 'Array',
    })),
  closePracticeFinder: () => set({ practiceModalOpen: false }),
  openTopicQuiz: (preselect) =>
    set({
      quizModalOpen: true,
      quizPreselect: preselect ?? null,
    }),
  closeTopicQuiz: () => set({ quizModalOpen: false, quizPreselect: null }),
  openA2zAddModal: (preselect) =>
    set({
      a2zAddModalOpen: true,
      a2zAddPreselect: preselect ?? null,
    }),
  closeA2zAddModal: () => set({ a2zAddModalOpen: false, a2zAddPreselect: null }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
  setNotificationPanelOpen: (notificationPanelOpen) => set({ notificationPanelOpen }),
  setSimulatedStreakStatus: (simulatedStreakStatus) =>
    set({ simulatedStreakStatus, autoAlertDismissedForStatus: null }),
  dismissEnableSoundPrompt: () => set({ enableSoundPromptDismissed: true }),
  dismissAutoAlert: (autoAlertDismissedForStatus) => set({ autoAlertDismissedForStatus }),
  bumpNotificationNowTick: () => set({ notificationNowTick: Date.now() }),
  setPendingStreakTaskPraise: (pendingStreakTaskPraise) => set({ pendingStreakTaskPraise }),
  startFocusTimer: (targetHours) =>
    set({ focusTimerStartedAt: Date.now(), focusTimerTargetHours: targetHours }),
  stopFocusTimer: () => set({ focusTimerStartedAt: null }),
  setWhatsNewBannerVersion: (whatsNewBannerVersion) => set({ whatsNewBannerVersion }),
  reset: () => set(INITIAL_STATE),
}));
