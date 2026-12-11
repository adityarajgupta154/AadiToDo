import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import type { RoadmapTaskDoc, UserProfile } from '@/types';

/**
 * Lightweight migration check without pulling `SEED_TASKS` or v1 diff tables
 * into the startup shell when the user is already on the current roadmap version.
 */
export function needsRoadmapMigration(
  profile: Pick<UserProfile, 'roadmapVersion'> | null | undefined,
  tasks: RoadmapTaskDoc[]
): boolean {
  if (!profile || tasks.length === 0) return false;
  const currentVersion = profile.roadmapVersion ?? 1;
  if (currentVersion >= ROADMAP_VERSION) return false;
  if (profile.roadmapVersion === 1) return true;
  const hasMissingTracks = tasks.some((t) => !t.track);
  const missingJsStarter = !tasks.some((t) => t.id === 'w1-js-01');
  return hasMissingTracks || missingJsStarter;
}

const WHATS_NEW_STORAGE_PREFIX = 'ai-roadmap-whats-new-v';

export function markWhatsNewPendingForUid(uid: string, version = ROADMAP_VERSION): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`, 'pending');
  } catch {
    // Ignore storage quota errors
  }
}

export function readWhatsNewPendingForUid(uid: string, version = ROADMAP_VERSION): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`) === 'pending';
  } catch {
    return false;
  }
}

export function dismissWhatsNewForUid(uid: string, version = ROADMAP_VERSION): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${WHATS_NEW_STORAGE_PREFIX}${version}:${uid}`);
  } catch {
    // Ignore storage quota errors
  }
}
