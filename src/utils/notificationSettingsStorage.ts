// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PK4B54XO72
import type { StreakNotificationSettings } from '@/types';

export const STREAK_NOTIFICATION_CACHE_KEY = 'ai-roadmap-notification-settings';

export const DEFAULT_STREAK_NOTIFICATION_SETTINGS: StreakNotificationSettings = {
  enabled: true,
  playSound: true,
  showReport: true,
  warnAfterTime: '21:00',
  volume: 0.75,
  browserNotify: false,
  soundMode: 'shuffle_daily',
  selectedSoundId: 'cidabhi',
  snoozeDate: null,
  snoozedUntil: null,
};

export function parseNotificationSettings(raw: unknown): StreakNotificationSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const timeStr =
    typeof obj.warnAfterTime === 'string' && /^\d{1,2}:\d{2}$/.test(obj.warnAfterTime)
      ? obj.warnAfterTime
      : DEFAULT_STREAK_NOTIFICATION_SETTINGS.warnAfterTime;
  const volRaw =
    typeof obj.volume === 'number' ? obj.volume : DEFAULT_STREAK_NOTIFICATION_SETTINGS.volume;
  const volume = Math.min(1, Math.max(0, Number.isNaN(volRaw) ? 0.75 : volRaw));

  const soundMode =
    obj.soundMode === 'random' || obj.soundMode === 'fixed' || obj.soundMode === 'shuffle_daily'
      ? obj.soundMode
      : 'shuffle_daily';

  return {
    enabled: obj.enabled !== false,
    playSound: obj.playSound !== false,
    showReport: obj.showReport !== false,
    warnAfterTime: timeStr,
    volume,
    browserNotify: obj.browserNotify === true,
    soundMode,
    selectedSoundId:
      typeof obj.selectedSoundId === 'string' && obj.selectedSoundId.trim()
        ? obj.selectedSoundId
        : 'cidabhi',
    snoozeDate: typeof obj.snoozeDate === 'string' ? obj.snoozeDate : null,
    snoozedUntil: typeof obj.snoozedUntil === 'number' ? obj.snoozedUntil : null,
  };
}

export function loadCachedNotificationSettings(): StreakNotificationSettings {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(STREAK_NOTIFICATION_CACHE_KEY);
    if (!raw) return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
    return parseNotificationSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS };
  }
}

export function saveCachedNotificationSettings(settings: StreakNotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STREAK_NOTIFICATION_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
