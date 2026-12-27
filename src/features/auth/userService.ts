// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XG224XGWWV
import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { getFirestoreDb } from '@/lib/firebaseDb';
import type { UserProfile } from '@/types';
import { formatYmd } from '@/utils/dateYmd';
import {
  DEFAULT_STREAK_NOTIFICATION_SETTINGS,
  loadCachedNotificationSettings,
  parseNotificationSettings,
  saveCachedNotificationSettings,
} from '@/utils/notificationSettingsStorage';

export async function ensureUserDoc(user: User): Promise<UserProfile> {
  const today = formatYmd(new Date());
  const cachedNotif = loadCachedNotificationSettings();
  const rawEmail = (user.email ?? '').toLowerCase();
  const defaultDisplayName = rawEmail === 'lex.abhijeet15@gmail.com' ? 'Abhijeet' : 'Builder';

  const fallbackProfile: UserProfile = {
    displayName: user.displayName ?? defaultDisplayName,
    email: user.email ?? '',
    startDate: today,
    dailyTargetHours: 3.5,
    theme: 'light',
    createdAt: today,
    roadmapVersion: ROADMAP_VERSION,
    showDailyBriefing: true,
    notificationSettings: cachedNotif,
  };

  const db = await getFirestoreDb();
  if (!db) return fallbackProfile;

  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, {
      displayName: fallbackProfile.displayName,
      email: fallbackProfile.email,
      startDate: fallbackProfile.startDate,
      dailyTargetHours: fallbackProfile.dailyTargetHours,
      theme: fallbackProfile.theme,
      roadmapVersion: ROADMAP_VERSION,
      showDailyBriefing: true,
      notificationSettings: DEFAULT_STREAK_NOTIFICATION_SETTINGS,
      createdAt: serverTimestamp(),
    });
    saveCachedNotificationSettings(DEFAULT_STREAK_NOTIFICATION_SETTINGS);
    return {
      ...fallbackProfile,
      notificationSettings: { ...DEFAULT_STREAK_NOTIFICATION_SETTINGS },
    };
  }

  const data = snap.data();
  const parsedNotif = data.notificationSettings
    ? parseNotificationSettings(data.notificationSettings)
    : cachedNotif;
  if (data.notificationSettings) {
    saveCachedNotificationSettings(parsedNotif);
  }

  return {
    displayName: typeof data.displayName === 'string' ? data.displayName : fallbackProfile.displayName,
    email: typeof data.email === 'string' ? data.email : fallbackProfile.email,
    startDate: typeof data.startDate === 'string' ? data.startDate : fallbackProfile.startDate,
    dailyTargetHours:
      typeof data.dailyTargetHours === 'number' ? data.dailyTargetHours : 3.5,
    theme: data.theme === 'dark' ? 'dark' : 'light',
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : today,
    roadmapVersion: typeof data.roadmapVersion === 'number' ? data.roadmapVersion : 1,
    lastBriefingDate:
      typeof data.lastBriefingDate === 'string' ? data.lastBriefingDate : undefined,
    showDailyBriefing: data.showDailyBriefing !== false,
    notificationSettings: parsedNotif,
  };
}
