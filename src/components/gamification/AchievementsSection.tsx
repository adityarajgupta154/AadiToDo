import {
  Check,
  Code2,
  Crown,
  Flame,
  Lock,
  Rocket,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { Badge, Card, RevealSection, TiltCard, Trophy3D } from '@/components/ui';
import { TrophyShelf3D } from '@/three';
import {
  BADGE_CATALOG,
  type AchievementDefinition,
  type AchievementTone,
} from '@/utils/gamification';
import { useGamificationStats } from './useGamificationStats';

const TONE_CLASSES: Record<
  AchievementTone,
  { unlockedBg: string; burstFill: string; iconColor: string }
> = {
  red: {
    unlockedBg: 'bg-month-1-tint',
    burstFill: '#D7263D',
    iconColor: '#FFFFFF',
  },
  gold: {
    unlockedBg: 'bg-month-2-tint',
    burstFill: '#F5B301',
    iconColor: '#1F2430',
  },
  blue: {
    unlockedBg: 'bg-month-3-tint',
    burstFill: '#3B82F6',
    iconColor: '#FFFFFF',
  },
  purple: {
    unlockedBg: 'bg-month-4-tint',
    burstFill: '#7C3AED',
    iconColor: '#FFFFFF',
  },
  green: {
    unlockedBg: 'bg-month-5-tint',
    burstFill: '#34A853',
    iconColor: '#FFFFFF',
  },
  cyan: {
    unlockedBg: 'bg-month-6-tint',
    burstFill: '#22B8CF',
    iconColor: '#113542',
  },
};

function BadgeSymbol({
  symbol,
  unlocked,
  color,
}: {
  symbol: AchievementDefinition['symbol'];
  unlocked: boolean;
  color: string;
}) {
  if (!unlocked) {
    return <Lock className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
  }
  const props = { className: 'h-4 w-4', style: { color }, 'aria-hidden': true as const };
  switch (symbol) {
    case 'check':
      return <Check {...props} />;
    case 'bolt':
      return <Zap {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'code':
      return <Code2 {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'rocket':
      return <Rocket {...props} />;
    case 'crown':
      return <Crown {...props} />;
  }
}

function StarburstMedallion({
  tone,
  symbol,
  unlocked,
}: {
  tone: AchievementTone;
  symbol: AchievementDefinition['symbol'];
  unlocked: boolean;
}) {
  const palette = TONE_CLASSES[tone];
  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 48 48"
        className="absolute inset-0 h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M24 2 L28.8 8.8 L37 6.8 L37.2 15.1 L44.8 18.2 L40.3 25.3 L44.4 32.6 L36.4 35.1 L35.6 43.4 L27.6 40.9 L22.4 47.4 L17.6 40.5 L9.4 42.3 L9.3 33.9 L1.8 30.8 L6.2 23.7 L2.3 16.4 L10.3 13.9 L11.1 5.6 L19.1 8.1 Z"
          fill={unlocked ? palette.burstFill : '#E2E8F0'}
          stroke="#1F2430"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative z-10 flex items-center justify-center">
        <BadgeSymbol symbol={symbol} unlocked={unlocked} color={palette.iconColor} />
      </span>
    </div>
  );
}

export interface AchievementsSectionProps {
  demoUnlockedIds?: string[];
}

export function AchievementsSection({ demoUnlockedIds }: AchievementsSectionProps = {}) {
  const { stats, earnedById, unlockedCount, totalCount, recentlyUnlockedBadgeIds } =
    useGamificationStats();

  const displayUnlockedCount = demoUnlockedIds ? demoUnlockedIds.length : unlockedCount;

  return (
    <RevealSection>
      <section id="achievements-section" aria-label="Hero Achievements" className="mt-6">
        <Card accent="red" radius="lg" className="comic-sticker relative overflow-hidden">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Trophy3D size={30} />
                <h2 className="font-display text-lg font-extrabold text-ink sm:text-xl">
                  Sticker Achievements
                </h2>
                <Badge variant="gold">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {displayUnlockedCount}/{totalCount} Unlocked
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Tasks, DSA streaks aur projects poore karke rare comic stickers collect karo!
              </p>
            </div>
          </div>

          <TrophyShelf3D
            stats={stats}
            earnedById={earnedById}
            recentlyUnlockedBadgeIds={recentlyUnlockedBadgeIds}
            demoUnlockedIds={demoUnlockedIds}
            className="mb-4"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {BADGE_CATALOG.map((badge) => {
              const unlocked = demoUnlockedIds
                ? demoUnlockedIds.includes(badge.id)
                : Boolean(earnedById[badge.id]) || badge.check(stats);
              const isNew = recentlyUnlockedBadgeIds.includes(badge.id);
              const palette = TONE_CLASSES[badge.tone];

              return (
                <TiltCard key={badge.id} className="h-full rounded-2xl">
                  <div
                    className={`relative flex h-full items-center gap-3 rounded-2xl p-3 transition-transform sm:flex-col sm:text-center ${
                      unlocked
                        ? `comic-sticker-sm ${palette.unlockedBg} ${isNew ? 'badge-pop' : ''}`
                        : 'border-2 border-dashed border-ink/20 bg-gray-50/80 opacity-75 dark:border-white/15 dark:bg-[#141926]'
                    }`}
                  >
                    {isNew && (
                      <span className="absolute -right-1.5 -top-2 rounded-full border-2 border-[#1F2430] bg-brand-red px-1.5 py-0.5 font-comic text-[10px] tracking-wider text-white">
                        NAYA!
                      </span>
                    )}

                    <StarburstMedallion
                      tone={badge.tone}
                      symbol={badge.symbol}
                      unlocked={unlocked}
                    />

                    <div className="min-w-0 flex-1 sm:flex-initial">
                      <p className="truncate font-display text-sm font-extrabold text-ink">
                        {badge.title}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold leading-tight text-ink-muted">
                        {unlocked ? badge.subtitle : badge.requirementText}
                      </p>
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </Card>
      </section>
    </RevealSection>
  );
}
