// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-N2DHI237FC
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/useAuth';
import { useLeetCode, useLogs, useTasks, useWeeks } from '@/hooks/useRoadmapData';
import {
  getAudioSnapshot,
  getDailyShuffledTrack,
  playAlertSound,
  playPraiseSound,
  playSignInSound,
  resolveTrackForAlert as resolveSoundTrack,
  SHABAS_SOUND,
  SIGNIN_SOUND,
  stopAlertSound,
  STREAK_SOUNDS,
  subscribeAudioState,
  unlockStreakAudio,
  type AudioStateSnapshot,
  type StreakSoundTrack,
} from '@/lib/audio';
import { updateUserSettings } from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { StreakNotificationSettings } from '@/types';
import { formatDateKey } from '@/utils/progress';
import {
  getStreakMessage,
  getStreakStatus,
  isNotificationSnoozedToday,
  loadCachedNotificationSettings,
  saveCachedNotificationSettings,
  type StreakStatusKind,
  type StreakStatusReport,
} from '@/utils/streakNotifications';
import { useRoadmapMetrics } from './RoadmapMetricsContext';

export async function showSystemNotification(title: string, body: string, tag = 'streak-alert') {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          tag,
          data: { url: '/app' },
        });
        return;
      }
    }
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
    });
  } catch {
    // Ignore browser/OS notification restrictions
  }
}

export interface StreakStateValue {
  user: User | null;
  displayName: string;
  loading: boolean;
  settings: StreakNotificationSettings;
  savingSettings: boolean;
  report: StreakStatusReport;
  message: { title: string; body: string };
  alertKey: string;
  isSnoozed: boolean;
  showRedDot: boolean;
  otherRemindersCount: number;
  audioState: AudioStateSnapshot;
  availableSounds: StreakSoundTrack[];
  praiseSound: StreakSoundTrack;
  signInSound: StreakSoundTrack;
  activeSoundTrack: StreakSoundTrack;
  dailyShuffledTrack: StreakSoundTrack;
  panelOpen: boolean;
  simulatedStatus: StreakStatusKind | null;
  enableSoundPromptDismissed: boolean;
  autoAlertDismissed: boolean;
}

export interface StreakActionsValue {
  setSimulatedStatus: (s: StreakStatusKind | null) => void;
  updateSettings: (patch: Partial<StreakNotificationSettings>) => Promise<void>;
  snoozeOneHour: () => Promise<void>;
  clearSnooze: () => Promise<void>;
  enableSoundFromGesture: (playImmediately?: boolean) => Promise<boolean>;
  dismissEnableSoundPrompt: () => void;
  dismissAutoAlert: () => void;
  playSoundNow: (overrideTrackId?: string) => Promise<boolean>;
  previewSoundTrack: (trackId: string) => Promise<void>;
  triggerPraiseSound: (toastText?: string) => Promise<boolean>;
  stopSound: () => void;
  togglePanel: () => Promise<void>;
  closePanel: () => void;
  testNotification: () => Promise<void>;
  toggleBrowserNotify: (next: boolean) => Promise<void>;
}

const StreakStateContext = createContext<StreakStateValue | null>(null);
const StreakActionsContext = createContext<StreakActionsValue | null>(null);

export function useHasStreakProvider(): boolean {
  return useContext(StreakStateContext) !== null;
}

export function StreakProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const { weeks } = useWeeks();
  const { tasks } = useTasks();
  const { questions } = useLeetCode();
  const { logs } = useLogs();
  const {
    activityMap,
    streaks,
    tasksByWeek,
    weekProgress,
    currentWeekIndex,
    dsaSolvedCount,
    dailyTargetHours,
    loading: roadmapLoading,
  } = useRoadmapMetrics();
  const toast = useToast();

  const panelOpen = useRoadmapStore((s) => s.notificationPanelOpen);
  const setPanelOpen = useRoadmapStore((s) => s.setNotificationPanelOpen);
  const rawSimulatedStatus = useRoadmapStore((s) => s.simulatedStreakStatus);
  const simulatedStatus = import.meta.env.DEV ? rawSimulatedStatus : null;
  const setSimulatedStatus = useRoadmapStore((s) => s.setSimulatedStreakStatus);
  const enableSoundPromptDismissed = useRoadmapStore((s) => s.enableSoundPromptDismissed);
  const dismissEnableSoundPrompt = useRoadmapStore((s) => s.dismissEnableSoundPrompt);
  const autoAlertDismissedForStatus = useRoadmapStore((s) => s.autoAlertDismissedForStatus);
  const dismissAutoAlert = useRoadmapStore((s) => s.dismissAutoAlert);
  const nowTick = useRoadmapStore((s) => s.notificationNowTick);

  const [cachedSettings, setCachedSettings] = useState<StreakNotificationSettings>(() =>
    loadCachedNotificationSettings()
  );
  const [audioState, setAudioState] = useState<AudioStateSnapshot>(() => getAudioSnapshot());
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    return subscribeAudioState(setAudioState);
  }, []);

  const settings = useMemo<StreakNotificationSettings>(() => {
    return profile?.notificationSettings ?? cachedSettings;
  }, [profile?.notificationSettings, cachedSettings]);

  const now = useMemo(() => new Date(nowTick), [nowTick]);
  const isSnoozed = useMemo(
    () => isNotificationSnoozedToday(settings, now),
    [settings, now]
  );

  const report = useMemo(
    () =>
      getStreakStatus({
        activityMap,
        streaks,
        tasks,
        weeks,
        tasksByWeek,
        weekProgress,
        currentWeekIndex,
        dsaSolvedCount,
        logs,
        dailyTargetHours,
        warnAfterTime: settings.warnAfterTime,
        now,
        simulatedStatus,
      }),
    [
      activityMap,
      streaks,
      tasks,
      weeks,
      tasksByWeek,
      weekProgress,
      currentWeekIndex,
      dsaSolvedCount,
      logs,
      dailyTargetHours,
      settings.warnAfterTime,
      now,
      simulatedStatus,
    ]
  );

  const message = useMemo(() => getStreakMessage(report), [report]);
  const todayKey = formatDateKey(now);
  const alertKey = `${report.status}:${todayKey}:${report.isSimulated ? 'sim' : 'live'}`;
  const soundMode = settings.soundMode ?? 'shuffle_daily';
  const dailyShuffledTrack = useMemo(() => getDailyShuffledTrack(now), [now]);
  const activeSoundTrack = useMemo(
    () =>
      soundMode === 'fixed'
        ? resolveSoundTrack('fixed', settings.selectedSoundId, now)
        : dailyShuffledTrack,
    [dailyShuffledTrack, now, settings.selectedSoundId, soundMode]
  );

  const showRedDot =
    Boolean(user) &&
    settings.enabled &&
    !isSnoozed &&
    (report.status === 'at_risk' || report.status === 'broken');

  const otherRemindersCount = useMemo(() => {
    if (!user) return 0;
    const revisit = questions.filter((q) => q.status === 'Revisit' || q.status === 'Stuck').length;
    const sunday = new Date().getDay() === 0 ? 1 : 0;
    return (revisit > 0 ? 1 : 0) + sunday;
  }, [questions, user]);

  const updateSettings = useCallback(
    async (patch: Partial<StreakNotificationSettings>) => {
      const next: StreakNotificationSettings = {
        ...settings,
        ...patch,
      };
      setCachedSettings(next);
      saveCachedNotificationSettings(next);

      if (!user) return;
      setSavingSettings(true);
      try {
        await updateUserSettings(user.uid, { notificationSettings: next });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save notification settings.');
      } finally {
        setSavingSettings(false);
      }
    },
    [settings, toast, user]
  );

  const snoozeOneHour = useCallback(async () => {
    stopAlertSound();
    const snoozedUntil = Date.now() + 60 * 60 * 1000;
    await updateSettings({
      snoozeDate: formatDateKey(new Date()),
      snoozedUntil,
    });
    setPanelOpen(false);
    toast.info('Streak alerts snoozed for 1 hour.');
  }, [setPanelOpen, toast, updateSettings]);

  const clearSnooze = useCallback(async () => {
    await updateSettings({ snoozeDate: null, snoozedUntil: null });
    toast.info('Snooze cleared.');
  }, [toast, updateSettings]);

  const enableSoundFromGesture = useCallback(
    async (playImmediately = true) => {
      if (playImmediately && settings.playSound) {
        const res = await playAlertSound(settings.volume, {
          mode: soundMode,
          selectedId: settings.selectedSoundId,
          now,
        });
        dismissEnableSoundPrompt();
        if (res.played) {
          toast.success(`Special voice playing ("${res.track.label}") — alerts active!`);
          return true;
        }
        if (res.reason === 'missing') {
          toast.warning('Audio files in /sounds/ are missing — visual alerts will still appear.');
        }
        return false;
      }

      const ok = await unlockStreakAudio();
      dismissEnableSoundPrompt();
      if (ok) {
        toast.success('Streak alert sound enabled!');
      } else if (getAudioSnapshot().status === 'missing') {
        toast.warning('Audio files in /sounds/ are missing — visual alerts will still appear.');
      }
      return ok;
    },
    [
      dismissEnableSoundPrompt,
      now,
      settings.playSound,
      settings.selectedSoundId,
      settings.volume,
      soundMode,
      toast,
    ]
  );

  const playSoundNow = useCallback(
    async (overrideTrackId?: string) => {
      if (!settings.playSound && !overrideTrackId) {
        toast.info('Sound playback is muted in Settings.');
        return false;
      }
      const res = await playAlertSound(settings.volume, {
        mode: soundMode,
        selectedId: settings.selectedSoundId,
        trackId: overrideTrackId,
        now,
      });
      if (!res.played && res.reason === 'missing') {
        toast.warning('Audio files in /sounds/ could not be loaded.');
      } else if (!res.played && res.reason === 'blocked') {
        toast.info('Tap "Play sound" again to allow audio in this browser.');
      }
      return res.played;
    },
    [now, settings.playSound, settings.selectedSoundId, settings.volume, soundMode, toast]
  );

  const previewSoundTrack = useCallback(
    async (trackId: string) => {
      if (audioState.playing && audioState.currentTrackId === trackId) {
        stopAlertSound();
        return;
      }
      const res =
        trackId === SHABAS_SOUND.id
          ? await playPraiseSound(settings.volume)
          : trackId === SIGNIN_SOUND.id
            ? await playSignInSound(settings.volume)
            : await playAlertSound(settings.volume, { trackId });
      if (!res.played && res.reason === 'missing') {
        toast.warning(`Audio track "${trackId}" could not be loaded.`);
      }
    },
    [audioState.currentTrackId, audioState.playing, settings.volume, toast]
  );

  const triggerPraiseSound = useCallback(
    async (toastText?: string) => {
      if (toastText) {
        toast.success(toastText);
      }
      if (!settings.playSound) return false;
      const res = await playPraiseSound(settings.volume);
      if (!res.played && res.reason === 'missing') {
        toast.warning('Completion sound /sounds/shabas-beta.mp3 could not be loaded.');
      }
      return res.played;
    },
    [settings.playSound, settings.volume, toast]
  );

  const stopSound = useCallback(() => {
    stopAlertSound();
  }, []);

  const togglePanel = useCallback(async () => {
    const nextOpen = !useRoadmapStore.getState().notificationPanelOpen;
    setPanelOpen(nextOpen);

    if (nextOpen) {
      const shouldPlay =
        settings.enabled &&
        settings.playSound &&
        !isSnoozed &&
        (report.status === 'at_risk' || report.status === 'broken');

      if (shouldPlay) {
        await playAlertSound(settings.volume, {
          mode: soundMode,
          selectedId: settings.selectedSoundId,
          now,
        });
      } else {
        await unlockStreakAudio();
      }
    }
  }, [
    isSnoozed,
    now,
    report.status,
    setPanelOpen,
    settings.enabled,
    settings.playSound,
    settings.selectedSoundId,
    settings.volume,
    soundMode,
  ]);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
  }, [setPanelOpen]);

  const testNotification = useCallback(async () => {
    if (settings.playSound) {
      const modeForTest = soundMode === 'fixed' ? 'fixed' : 'random';
      const res = await playAlertSound(settings.volume, {
        mode: modeForTest,
        selectedId: settings.selectedSoundId,
      });
      if (!res.played && res.reason === 'missing') {
        toast.warning('Audio files in /sounds/ missing — showing visual sample alert.');
      } else if (res.played) {
        toast.info(`Playing "${res.track.label}"`);
      }
    } else {
      await unlockStreakAudio();
    }
    const sampleMsg = getStreakMessage({
      ...report,
      status: 'at_risk',
      currentStreak: Math.max(3, report.currentStreak),
    });
    toast.warning(`Test Alert: ${sampleMsg.body}`);
    if (settings.browserNotify) {
      void showSystemNotification(sampleMsg.title, sampleMsg.body, 'streak-test');
    }
    setPanelOpen(true);
  }, [
    report,
    setPanelOpen,
    settings.browserNotify,
    settings.playSound,
    settings.selectedSoundId,
    settings.volume,
    soundMode,
    toast,
  ]);

  const toggleBrowserNotify = useCallback(
    async (next: boolean) => {
      if (!next) {
        await updateSettings({ browserNotify: false });
        return;
      }

      if (typeof window === 'undefined' || !('Notification' in window)) {
        toast.warning('Browser notifications are not supported in this browser.');
        return;
      }
      if (Notification.permission === 'granted') {
        await updateSettings({ browserNotify: true });
        toast.success('System notifications enabled while the app is open!');
        return;
      }
      if (Notification.permission === 'denied') {
        toast.error('Browser notifications were blocked in site settings.');
        await updateSettings({ browserNotify: false });
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        await updateSettings({ browserNotify: true });
        toast.success('System notifications enabled while the app is open!');
      } else {
        await updateSettings({ browserNotify: false });
        toast.info('Browser notification permission was not granted.');
      }
    },
    [toast, updateSettings]
  );

  const handleSetSimulatedStatus = useCallback(
    (s: StreakStatusKind | null) => setSimulatedStatus(s),
    [setSimulatedStatus]
  );

  const handleDismissAutoAlert = useCallback(
    () => dismissAutoAlert(alertKey),
    [alertKey, dismissAutoAlert]
  );

  const stateValue = useMemo<StreakStateValue>(
    () => ({
      user,
      displayName: profile?.displayName ?? user?.displayName ?? 'Builder',
      loading: roadmapLoading,
      settings,
      savingSettings,
      report,
      message,
      alertKey,
      isSnoozed,
      showRedDot,
      otherRemindersCount,
      audioState,
      availableSounds: STREAK_SOUNDS,
      praiseSound: SHABAS_SOUND,
      signInSound: SIGNIN_SOUND,
      activeSoundTrack,
      dailyShuffledTrack,
      panelOpen,
      simulatedStatus,
      enableSoundPromptDismissed,
      autoAlertDismissed: autoAlertDismissedForStatus === alertKey,
    }),
    [
      user,
      profile?.displayName,
      roadmapLoading,
      settings,
      savingSettings,
      report,
      message,
      alertKey,
      isSnoozed,
      showRedDot,
      otherRemindersCount,
      audioState,
      activeSoundTrack,
      dailyShuffledTrack,
      panelOpen,
      simulatedStatus,
      enableSoundPromptDismissed,
      autoAlertDismissedForStatus,
    ]
  );

  const actionsValue = useMemo<StreakActionsValue>(
    () => ({
      setSimulatedStatus: handleSetSimulatedStatus,
      updateSettings,
      snoozeOneHour,
      clearSnooze,
      enableSoundFromGesture,
      dismissEnableSoundPrompt,
      dismissAutoAlert: handleDismissAutoAlert,
      playSoundNow,
      previewSoundTrack,
      triggerPraiseSound,
      stopSound,
      togglePanel,
      closePanel,
      testNotification,
      toggleBrowserNotify,
    }),
    [
      handleSetSimulatedStatus,
      updateSettings,
      snoozeOneHour,
      clearSnooze,
      enableSoundFromGesture,
      dismissEnableSoundPrompt,
      handleDismissAutoAlert,
      playSoundNow,
      previewSoundTrack,
      triggerPraiseSound,
      stopSound,
      togglePanel,
      closePanel,
      testNotification,
      toggleBrowserNotify,
    ]
  );

  return (
    <StreakStateContext.Provider value={stateValue}>
      <StreakActionsContext.Provider value={actionsValue}>
        {children}
      </StreakActionsContext.Provider>
    </StreakStateContext.Provider>
  );
}

export function useStreakState(): StreakStateValue {
  const ctx = useContext(StreakStateContext);
  if (!ctx) {
    throw new Error('useStreakState must be used within StreakProvider.');
  }
  return ctx;
}

export function useStreakActions(): StreakActionsValue {
  const ctx = useContext(StreakActionsContext);
  if (!ctx) {
    throw new Error('useStreakActions must be used within StreakProvider.');
  }
  return ctx;
}

export function useStreakNotifications() {
  const state = useStreakState();
  const actions = useStreakActions();
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
}
