import { Award, Shield, Sparkles, Zap } from 'lucide-react';
import { Card, TiltCard } from '@/components/ui/Card';
import { OrbitText } from '@/motion';
import type { XpStats } from '@/utils/gamification';
import { useGamificationStats } from './useGamificationStats';

export interface XpLevelBarProps {
  variant?: 'card' | 'pill';
  /** Optional static override for DEV /styleguide demos */
  demoXpStats?: XpStats;
  className?: string;
}

function LevelEmblem({ level, color }: { level: number; color: string }) {
  const Icon = level >= 5 ? Sparkles : level >= 4 ? Award : level >= 2 ? Zap : Shield;
  return (
    <span
      style={{ backgroundColor: color }}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#1F2430] text-white shadow-sticker-sm"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

export function XpLevelBar({
  variant = 'card',
  demoXpStats,
  className = '',
}: XpLevelBarProps) {
  const live = useGamificationStats();
  const xp = demoXpStats ?? live.xp;

  if (variant === 'pill') {
    return (
      <a
        href="#achievements-section"
        title={`Level ${xp.level}: ${xp.levelName} (${xp.totalXp} XP)`}
        className={`inline-flex items-center gap-2 rounded-full border-2 border-[#1F2430] bg-month-2-tint px-2.5 py-1 text-xs font-extrabold text-ink shadow-sticker-sm transition-transform hover:-translate-y-0.5 dark:border-amber-400/70 dark:bg-[#2a2212] dark:text-amber-200 ${className}`}
      >
        <span
          style={{ backgroundColor: xp.badgeColor }}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#1F2430] text-[10px] font-black text-white"
        >
          {xp.level}
        </span>
        <span className="font-display tracking-tight">{xp.levelName}</span>
        <span className="tabular-nums text-ink-muted dark:text-amber-300/80">
          {xp.totalXp} XP
        </span>
      </a>
    );
  }

  return (
    <TiltCard className={`rounded-poster ${className}`}>
      <Card
        accent="gold"
        tinted
        padding="sm"
        className="comic-sticker relative overflow-hidden"
      >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <OrbitText
            text={`LVL ${xp.level} • ${xp.levelName.toUpperCase()} • ${xp.totalXp} XP`}
            radius={25}
            speed={15}
            fontSize={5.8}
            colour={xp.badgeColor}
            ariaLabel={`Level ${xp.level} ${xp.levelName} badge`}
          >
            <LevelEmblem level={xp.level} color={xp.badgeColor} />
          </OrbitText>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-md border border-[#1F2430] bg-white px-1.5 py-0.5 font-comic text-[11px] tracking-wider text-brand-red-deep dark:border-amber-400/60 dark:bg-[#181d29] dark:text-amber-300">
                LVL {xp.level}
              </span>
              <h3 className="truncate font-display text-sm font-extrabold text-ink sm:text-base">
                Rank: {xp.levelName}
              </h3>
            </div>
            <p className="text-[11px] font-semibold text-ink-muted">
              {xp.nextLevelName
                ? `${xp.xpToNext} XP away from ${xp.nextLevelName}`
                : 'Max Rank Reached! True AI Hero 🔥'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border-2 border-[#1F2430] bg-white px-2.5 py-1 text-xs font-extrabold tabular-nums text-ink shadow-sticker-sm dark:border-amber-400/60 dark:bg-[#181d29] dark:text-amber-200">
            {xp.totalXp.toLocaleString()} XP
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={xp.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Level ${xp.level} ${xp.levelName} progress`}
        className="toy-progress-track mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-white dark:bg-[#111726]"
      >
        <div
          className="toy-progress-tube h-full rounded-full transition-[width] duration-500 ease-out"
          style={{
            width: `${xp.progressPercent}%`,
            background: `linear-gradient(90deg, ${xp.badgeColor}, #F5B301)`,
          }}
        />
      </div>
      </Card>
    </TiltCard>
  );
}
