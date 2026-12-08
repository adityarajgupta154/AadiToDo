import { useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/Toast';
import { TOAST_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';
import { saveEarnedBadges } from '@/lib/firestoreService';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { triggerFireworksCelebration } from '@/utils/confetti';
import { evaluateMissingBadges } from '@/utils/gamification';
import { useGamificationStats } from './useGamificationStats';

/**
 * Persists newly earned sticker badges to users/{uid}/badges idempotently
 * and celebrates live unlocks with a toast + unlock pop animation.
 */
export function BadgeSyncWatcher() {
  const { user } = useAuth();
  const { loading, badgesReady, stats, earnedById } = useGamificationStats();
  const markRecentlyUnlocked = useRoadmapStore((s) => s.markRecentlyUnlockedBadges);
  const toast = useToast();

  const hasSyncedOnceRef = useRef<string | null>(null);
  const writingIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user) {
      hasSyncedOnceRef.current = null;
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

  return null;
}
