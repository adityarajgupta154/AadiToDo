// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-BS5TA6RA5K
import type { Firestore } from 'firebase-admin/firestore';

export interface QuizUsageState {
  dateKey: string;
  minuteBucket: number;
  dailyCount: number;
  minuteCount: number;
  dailyLimit: number;
  minuteLimit: number;
  updatedAt: string;
}

export interface GlobalQuizUsageState {
  dateKey: string;
  dailyCount: number;
  updatedAt: string;
}

export interface QuotaCheckResult {
  allowed: boolean;
  reason?: 'minute' | 'daily' | 'global';
  retryAfterSec?: number;
  nextUserUsage: QuizUsageState;
  nextGlobalUsage: GlobalQuizUsageState;
}

export function getUtcDateKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function getMinuteBucket(nowMs: number): number {
  return Math.floor(nowMs / 60_000);
}

export function evaluateQuotaWindow(params: {
  existingUser?: Partial<QuizUsageState> | null;
  existingGlobal?: Partial<GlobalQuizUsageState> | null;
  nowMs: number;
  userDailyLimit: number;
  userMinuteLimit: number;
  globalDailyLimit: number;
}): QuotaCheckResult {
  const {
    existingUser,
    existingGlobal,
    nowMs,
    userDailyLimit,
    userMinuteLimit,
    globalDailyLimit,
  } = params;

  const dateKey = getUtcDateKey(nowMs);
  const minuteBucket = getMinuteBucket(nowMs);
  const nowIso = new Date(nowMs).toISOString();

  const currentGlobalDaily =
    existingGlobal?.dateKey === dateKey ? Math.max(0, existingGlobal.dailyCount ?? 0) : 0;

  const currentUserDaily =
    existingUser?.dateKey === dateKey ? Math.max(0, existingUser.dailyCount ?? 0) : 0;

  const currentUserMinute =
    existingUser?.dateKey === dateKey && existingUser?.minuteBucket === minuteBucket
      ? Math.max(0, existingUser.minuteCount ?? 0)
      : 0;

  const currentUserState: QuizUsageState = {
    dateKey,
    minuteBucket,
    dailyCount: currentUserDaily,
    minuteCount: currentUserMinute,
    dailyLimit: userDailyLimit,
    minuteLimit: userMinuteLimit,
    updatedAt: nowIso,
  };

  const currentGlobalState: GlobalQuizUsageState = {
    dateKey,
    dailyCount: currentGlobalDaily,
    updatedAt: nowIso,
  };

  if (currentGlobalDaily >= globalDailyLimit) {
    return {
      allowed: false,
      reason: 'global',
      nextUserUsage: currentUserState,
      nextGlobalUsage: currentGlobalState,
    };
  }

  if (currentUserDaily >= userDailyLimit) {
    return {
      allowed: false,
      reason: 'daily',
      nextUserUsage: currentUserState,
      nextGlobalUsage: currentGlobalState,
    };
  }

  if (currentUserMinute >= userMinuteLimit) {
    const nextMinuteMs = (minuteBucket + 1) * 60_000;
    const retryAfterSec = Math.max(1, Math.ceil((nextMinuteMs - nowMs) / 1000));
    return {
      allowed: false,
      reason: 'minute',
      retryAfterSec,
      nextUserUsage: currentUserState,
      nextGlobalUsage: currentGlobalState,
    };
  }

  return {
    allowed: true,
    nextUserUsage: {
      dateKey,
      minuteBucket,
      dailyCount: currentUserDaily + 1,
      minuteCount: currentUserMinute + 1,
      dailyLimit: userDailyLimit,
      minuteLimit: userMinuteLimit,
      updatedAt: nowIso,
    },
    nextGlobalUsage: {
      dateKey,
      dailyCount: currentGlobalDaily + 1,
      updatedAt: nowIso,
    },
  };
}

export async function consumeQuizQuota(params: {
  firestore: Firestore;
  uid: string;
  nowMs?: number;
  userDailyLimit: number;
  userMinuteLimit: number;
  globalDailyLimit: number;
}): Promise<QuotaCheckResult> {
  const {
    firestore,
    uid,
    nowMs = Date.now(),
    userDailyLimit,
    userMinuteLimit,
    globalDailyLimit,
  } = params;

  const userUsageRef = firestore.doc(`users/${uid}/meta/quizUsage`);
  const globalUsageRef = firestore.doc('appMeta/quizUsageGlobal');

  return firestore.runTransaction(async (tx) => {
    const [userSnap, globalSnap] = await Promise.all([
      tx.get(userUsageRef),
      tx.get(globalUsageRef),
    ]);

    const result = evaluateQuotaWindow({
      existingUser: userSnap.exists ? (userSnap.data() as Partial<QuizUsageState>) : null,
      existingGlobal: globalSnap.exists ? (globalSnap.data() as Partial<GlobalQuizUsageState>) : null,
      nowMs,
      userDailyLimit,
      userMinuteLimit,
      globalDailyLimit,
    });

    if (result.allowed) {
      tx.set(userUsageRef, result.nextUserUsage);
      tx.set(globalUsageRef, result.nextGlobalUsage);
    }

    return result;
  });
}
