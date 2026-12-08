import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';

async function showSystemNotification(title: string, body: string, tag = 'streak-alert') {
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
import {
  useLeetCode,
  useLogs,
  useRoadmapMetrics,
  useTasks,
  useWeeks,
} from '@/hooks/useRoadmapData';
import {
  getAudioSnapshot,
  getDailyShuffledTrack,
  playAlertSound,
  playPraiseSound,
  playSignInSound,
  preloadStreakAudio,
  resolveTrackForAlert,
  SHABAS_SOUND,
  SIGNIN_SOUND,
  stopAlertSound,
  STREAK_SOUNDS,
  subscribeAudioState,
  unlockStreakAudio,
  type AudioStateSnapshot,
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
} from '@/utils/streakNotifications';

export function useStreakNotifications() {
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
        ? resolveTrackForAlert('fixed', settings.selectedSoundId, now)
        : dailyShuffledTrack,
    [dailyShuffledTrack, now, settings.selectedSoundId, soundMode]
  );

  const showRedDot =
    Boolean(user) &&
    settings.enabled &&
    !isSnoozed &&
    (report.status === 'at_risk' || report.status === 'broken');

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
      // Rotate/shuffle across all available tracks when testing so each click previews a fresh sound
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

  // Also list non-streak mission reminders (Sunday / overdue / Revisit DSA) for reference in panel
  const otherRemindersCount = useMemo(() => {
    if (!user) return 0;
    const revisit = questions.filter((q) => q.status === 'Revisit' || q.status === 'Stuck').length;
    const sunday = new Date().getDay() === 0 ? 1 : 0;
    return (revisit > 0 ? 1 : 0) + sunday;
  }, [questions, user]);

  return {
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
    setSimulatedStatus: (s: StreakStatusKind | null) => setSimulatedStatus(s),
    updateSettings,
    snoozeOneHour,
    clearSnooze,
    enableSoundFromGesture,
    dismissEnableSoundPrompt,
    dismissAutoAlert: () => dismissAutoAlert(alertKey),
    playSoundNow,
    previewSoundTrack,
    triggerPraiseSound,
    stopSound,
    togglePanel,
    closePanel,
    testNotification,
    toggleBrowserNotify,
  };
}

/**
 * Mounts once inside ProtectedRoute to preload audio, check streak status every minute
 * and on tab visibility return, and dispatch auto alerts when transitioning to at_risk/broken.
 */
export function StreakNotificationWatcher() {
  const { user, profile } = useAuth();
  const { loading, settings, report, message, isSnoozed } = useStreakNotifications();
  const bumpNowTick = useRoadmapStore((s) => s.bumpNotificationNowTick);
  const toast = useToast();

  const lastAlertedKey = useRef<string | null>(null);
  const loadedForUid = useRef<string | null>(null);
  const prevLiveStatusRef = useRef<StreakStatusKind | null>(null);

  // Preload audio & set 60s timer + visibility listener
  useEffect(() => {
    if (!user) return;
    void preloadStreakAudio();

    const intervalId = window.setInterval(() => {
      bumpNowTick();
    }, 60_000);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        bumpNowTick();
      }
    };
    const onFocus = () => bumpNowTick();

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [bumpNowTick, user]);

  // Reset tracker on user change
  useEffect(() => {
    if (user?.uid !== loadedForUid.current) {
      loadedForUid.current = user?.uid ?? null;
      lastAlertedKey.current = null;
      prevLiveStatusRef.current = null;
    }
  }, [user?.uid]);

  // Play shabas-beta.mp3 when streak recovers from at_risk/broken -> safe
  useEffect(() => {
    if (!user || !profile || loading) return;
    const prev = prevLiveStatusRef.current;
    prevLiveStatusRef.current = report.liveStatus;

    if ((prev === 'at_risk' || prev === 'broken') && report.liveStatus === 'safe') {
      toast.success('Shabas beta! Streak saved for today!');
      if (settings.playSound && getAudioSnapshot().unlocked) {
        void playPraiseSound(settings.volume);
      }
    }
  }, [loading, profile, report.liveStatus, settings.playSound, settings.volume, toast, user]);

  // Detect transitions into at_risk or broken while app is open
  useEffect(() => {
    if (!user || !profile || loading) return;
    if (!settings.enabled || isSnoozed) return;

    const todayKey = formatDateKey(new Date());
    const currentKey = `${report.status}:${todayKey}:${report.isSimulated ? 'sim' : 'live'}`;

    if (report.status !== 'at_risk' && report.status !== 'broken') {
      lastAlertedKey.current = currentKey;
      return;
    }

    if (lastAlertedKey.current === currentKey) return;
    lastAlertedKey.current = currentKey;

    toast.warning(message.body);

    // Only attempt automatic audio play if sound was already unlocked via an earlier click
    if (settings.playSound && getAudioSnapshot().unlocked) {
      void playAlertSound(settings.volume, {
        mode: settings.soundMode ?? 'shuffle_daily',
        selectedId: settings.selectedSoundId,
        now: new Date(),
      });
    }

    if (settings.browserNotify) {
      void showSystemNotification(message.title, message.body, 'streak-alert');
    }
  }, [
    isSnoozed,
    loading,
    message.body,
    message.title,
    profile,
    report.isSimulated,
    report.status,
    settings.browserNotify,
    settings.enabled,
    settings.playSound,
    settings.selectedSoundId,
    settings.soundMode,
    settings.volume,
    toast,
    user,
  ]);

  return null;
}
