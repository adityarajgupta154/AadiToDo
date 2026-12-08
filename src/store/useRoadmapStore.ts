import { create } from 'zustand';
import type {
  EarnedBadgeDoc,
  LeetCodeQuestionDoc,
  ProjectDoc,
  ResourceDoc,
  RoadmapTaskDoc,
  RoadmapWeekDoc,
  StudyLogDoc,
} from '@/types';
import type { StreakStatusKind } from '@/utils/streakNotifications';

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
  loading: boolean;
  seeding: boolean;
  error: string | null;
  syncedUid: string | null;
  previewRevisionBanner: boolean;
  briefingOpen: boolean;
  practiceModalOpen: boolean;
  practiceModalTopic: string;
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

  setWeeks: (weeks: RoadmapWeekDoc[]) => void;
  setTasks: (tasks: RoadmapTaskDoc[]) => void;
  setLeetcode: (leetcode: LeetCodeQuestionDoc[]) => void;
  setProjects: (projects: ProjectDoc[]) => void;
  setLogs: (logs: StudyLogDoc[]) => void;
  setResources: (resources: ResourceDoc[]) => void;
  setBadges: (badges: EarnedBadgeDoc[]) => void;
  markRecentlyUnlockedBadges: (ids: string[]) => void;
  setLoading: (loading: boolean) => void;
  setSeeding: (seeding: boolean) => void;
  setError: (error: string | null) => void;
  setSyncedUid: (uid: string | null) => void;
  setPreviewRevisionBanner: (preview: boolean) => void;
  setBriefingOpen: (open: boolean) => void;
  openPracticeFinder: (topic?: string) => void;
  closePracticeFinder: () => void;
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
  reset: () => void;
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
  loading: true,
  seeding: false,
  error: null as string | null,
  syncedUid: null as string | null,
  previewRevisionBanner: false,
  briefingOpen: false,
  practiceModalOpen: false,
  practiceModalTopic: 'Array',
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
  openPracticeFinder: (topic) =>
    set((s) => ({
      practiceModalOpen: true,
      practiceModalTopic: topic?.trim() || s.practiceModalTopic || 'Array',
    })),
  closePracticeFinder: () => set({ practiceModalOpen: false }),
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
  reset: () => set(INITIAL_STATE),
}));
