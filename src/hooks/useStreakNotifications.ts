// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-USGPZVDL66
import { useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/useAuth';
import {
  showSystemNotification,
  StreakProvider,
  useStreakActions,
  useStreakNotifications,
  useStreakState,
} from '@/contexts/StreakContext';
import {
  getAudioSnapshot,
  playAlertSound,
  playPraiseSound,
  preloadStreakAudio,
} from '@/lib/audio';
import { subscribe60s } from '@/lib/scheduler';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { formatDateKey } from '@/utils/progress';
import type { StreakStatusKind } from '@/utils/streakNotifications';

export { StreakProvider, useStreakActions, useStreakNotifications, useStreakState };

/**
 * Mounts once inside ProtectedRoute to preload audio, check streak status every minute
 * and on tab visibility return, and dispatch auto alerts when transitioning to at_risk/broken.
 */
export function StreakNotificationWatcher() {
  const { user, profile } = useAuth();
  const { loading, settings, report, message, isSnoozed } = useStreakState();
  const bumpNowTick = useRoadmapStore((s) => s.bumpNotificationNowTick);
  const toast = useToast();

  const lastAlertedKey = useRef<string | null>(null);
  const loadedForUid = useRef<string | null>(null);
  const prevLiveStatusRef = useRef<StreakStatusKind | null>(null);

  // Preload audio & subscribe to shared 60s scheduler (auto-pauses when tab is hidden)
  useEffect(() => {
    if (!user) return;
    void preloadStreakAudio();

    const unsub60s = subscribe60s(() => {
      bumpNowTick();
    });
    const onFocus = () => bumpNowTick();
    window.addEventListener('focus', onFocus);

    return () => {
      unsub60s();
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
