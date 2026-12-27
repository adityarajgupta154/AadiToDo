// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TDRRVVDTVQ
import { useState } from 'react';
import {
  BADGE_CATALOG,
  type GamificationMetricsInput,
} from '@/utils/gamification';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import type { TrophyMedalItem } from './scenes/TrophyShelf3DScene';
import { TrophyShelfFallback3D } from './Fallbacks3D';
import { LazyThreeGate } from './webglSupport';

const LazyTrophyShelf3DScene = lazyWithRetry(() => import('./scenes/TrophyShelf3DScene'));

export interface TrophyShelf3DProps {
  stats: GamificationMetricsInput;
  earnedById: Record<string, unknown>;
  recentlyUnlockedBadgeIds?: string[];
  demoUnlockedIds?: string[];
  className?: string;
}

/**
 * Interactive draggable 3D shelf of achievement medals (unlocked shine gold, locked silhouettes,
 * newly earned spin + sparkles), with static CSS/SVG fallback in Lite/Off/no-WebGL.
 */
export function TrophyShelf3D({
  stats,
  earnedById,
  recentlyUnlockedBadgeIds = [],
  demoUnlockedIds,
  className = '',
}: TrophyShelf3DProps) {
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null);

  const items: TrophyMedalItem[] = BADGE_CATALOG.map((badge) => ({
    id: badge.id,
    title: badge.title,
    tone: badge.tone,
    unlocked: demoUnlockedIds
      ? demoUnlockedIds.includes(badge.id)
      : Boolean(earnedById[badge.id]) || badge.check(stats),
    isNew: recentlyUnlockedBadgeIds.includes(badge.id),
  }));

  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      <LazyThreeGate
        fallback={
          <TrophyShelfFallback3D
            stats={stats}
            earnedById={earnedById}
            demoUnlockedIds={demoUnlockedIds}
          />
        }
      >
        {({ active, isMobile, maxDpr }) => (
          <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#1F2430]/15 bg-gradient-to-b from-month-2-tint/65 to-white p-2 dark:border-amber-400/30 dark:from-[#1b2234] dark:to-[#121725]">
            <div className="h-[168px] w-full max-w-full overflow-hidden rounded-xl">
              <LazyTrophyShelf3DScene
                active={active}
                isMobile={isMobile}
                maxDpr={maxDpr}
                items={items}
                onSelectMedal={(m) =>
                  setSelectedTitle(`${m.title} (${m.unlocked ? 'Unlocked' : 'Locked'})`)
                }
              />
            </div>
            <div className="mt-1 flex items-center justify-between px-2 text-[11px] font-bold text-ink-muted">
              <span>Drag shelf to rotate 3D medals</span>
              {selectedTitle && <span className="text-brand-red">{selectedTitle}</span>}
            </div>
          </div>
        )}
      </LazyThreeGate>
    </div>
  );
}
