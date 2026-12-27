// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IWGQBXTD73
import { useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/Toast';
import { TOAST_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';
import { saveEarnedBadges, saveRewardsProfile } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { triggerFireworksCelebration } from '@/utils/confetti';
import { evaluateMissingBadges, getCurrentWeekKey } from '@/utils/gamification';
import { getUnlockedOutfitsForLevel } from '@/utils/themeEngine';
import { useGamificationStats } from './useGamificationStats';

/**
 * Persists newly earned sticker badges to users/{uid}/badges idempotently,
 * initializes/replenishes weekly Streak Freeze tokens, and celebrates level-ups.
 */
export function BadgeSyncWatcher() {
  const { user } = useAuth();
  const { loading, badgesReady, stats, xp, earnedById } = useGamificationStats();
  const rewards = useRoadmapStore((s) => s.rewards);
  const markRecentlyUnlocked = useRoadmapStore((s) => s.markRecentlyUnlockedBadges);
  const toast = useToast();

  const hasSyncedOnceRef = useRef<string | null>(null);
  const rewardsInitializedForUidRef = useRef<string | null>(null);
  const writingIdsRef = useRef<Set<string>>(new Set());

  // 1) Sync earned sticker badges
  useEffect(() => {
    if (!user) {
      hasSyncedOnceRef.current = null;
      rewardsInitializedForUidRef.current = null;
      writingIdsRef.current.clear();
      return;
    }
    if (loading || !badgesReady) return;

    const uid = user.uid;
    const isInitialPass = hasSyncedOnceRef.current !== uid;
    hasSyncedOnceRef.current = uid;

    const existingIds = new Set([...Object.keys(earnedById), ...writingIdsRef.current]);
    const missing = evaluateMissingBadges(stats, existingIds);
    if (missing.length === 0) return;

    const now = new Date().toISOString();
    missing.forEach((b) => writingIdsRef.current.add(b.id));

    saveEarnedBadges(
      uid,
      missing.map((b) => ({ badgeId: b.id, title: b.title, unlockedAt: now }))
    )
      .then(() => {
        if (!isInitialPass) {
          markRecentlyUnlocked(missing.map((b) => b.id));
          triggerFireworksCelebration();
          playSfx('levelUp');
          useGamificationFeedbackStore
            .getState()
            .showCelebration(
              missing.length === 1
                ? `Badge Unlocked: ${missing[0].title}!`
                : `${missing.length} New Badges Unlocked!`,
              missing[0].subtitle
            );
          toast.success(
            missing.length === 1
              ? TOAST_COPY.badgeUnlocked(missing[0].title)
              : `Double Dhamaka! ${missing.length} new badges unlocked 🏅`
          );
        }
      })
      .catch(() => {
        missing.forEach((b) => writingIdsRef.current.delete(b.id));
      });
  }, [badgesReady, earnedById, loading, markRecentlyUnlocked, stats, toast, user]);

  // 2) Weekly Streak Freeze replenishment + Level-Up celebration
  useEffect(() => {
    if (!user || loading) return;
    const uid = user.uid;
    const currentWeekKey = getCurrentWeekKey(new Date());
    const nowIso = new Date().toISOString();
    const earnedOutfits = getUnlockedOutfitsForLevel(xp.level);

    if (!rewards) {
      if (rewardsInitializedForUidRef.current === `${uid}:${currentWeekKey}`) return;
      rewardsInitializedForUidRef.current = `${uid}:${currentWeekKey}`;
      const initial = {
        bonusXp: 0,
        freezeTokens: 1,
        freezeWeekKey: currentWeekKey,
        frozenDateKeys: [],
        unlockedOutfits: earnedOutfits,
        lastCelebratedLevel: xp.level,
        updatedAt: nowIso,
      };
      useRoadmapStore.getState().setRewards({ id: 'summary', ...initial });
      void saveRewardsProfile(uid, initial).catch(() => {
        rewardsInitializedForUidRef.current = null;
      });
      return;
    }

    const needsWeeklyFreeze = rewards.freezeWeekKey !== currentWeekKey;
    const leveledUp = xp.level > rewards.lastCelebratedLevel;
    const outfitsMissing = earnedOutfits.some((o) => !rewards.unlockedOutfits.includes(o));

    if (!needsWeeklyFreeze && !leveledUp && !outfitsMissing) return;

    const nextFreezeTokens = needsWeeklyFreeze ? Math.max(1, rewards.freezeTokens) : rewards.freezeTokens;
    const nextOutfits = Array.from(new Set([...rewards.unlockedOutfits, ...earnedOutfits]));
    const nextRewards = {
      bonusXp: rewards.bonusXp,
      freezeTokens: nextFreezeTokens,
      freezeWeekKey: currentWeekKey,
      frozenDateKeys: rewards.frozenDateKeys,
      unlockedOutfits: nextOutfits,
      lastCelebratedLevel: Math.max(rewards.lastCelebratedLevel, xp.level),
      updatedAt: nowIso,
    };

    const wasSynced = rewardsInitializedForUidRef.current === uid;
    rewardsInitializedForUidRef.current = uid;
    useRoadmapStore.getState().setRewards({ id: 'summary', ...nextRewards });
    void saveRewardsProfile(uid, nextRewards).catch(() => {});

    if (leveledUp && wasSynced) {
      playSfx('levelUp', true);
      triggerFireworksCelebration();
      useGamificationFeedbackStore
        .getState()
        .showCelebration(
          `Level ${xp.level}: ${xp.levelName}! 🚀`,
          `Shabash! ${xp.totalXp.toLocaleString()} XP reached — check Settings for unlocked outfits!`
        );
      toast.success(`Level Up! You're now Level ${xp.level} (${xp.levelName}) 🎉`);
    }
  }, [loading, rewards, toast, user, xp.level, xp.levelName, xp.totalXp]);

  return null;
}
