// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-FSGHWNKY7C
import { Award, Shield, Sparkles, Zap } from 'lucide-react';
import { InkProgressBar, PaperCard, StickerBadge } from '@/components/notebook';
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
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-nb-ink/70 text-white"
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
        className={`inline-flex items-center gap-2 rounded-full border border-nb-ink/70 bg-[var(--tint-yellow)] px-2.5 py-1 text-xs font-semibold text-nb-ink transition-colors hover:opacity-90 ${className}`}
      >
        <span
          style={{ backgroundColor: xp.badgeColor }}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
        >
          {xp.level}
        </span>
        <span className="font-heading">{xp.levelName}</span>
        <span className="font-mono tabular-nums text-nb-ink-2">{xp.totalXp} XP</span>
      </a>
    );
  }

  return (
    <PaperCard tint="yellow" padding="sm" className={className}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <LevelEmblem level={xp.level} color={xp.badgeColor} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <StickerBadge tone="neutral">LVL {xp.level}</StickerBadge>
              <h3 className="truncate font-heading text-sm font-bold text-nb-ink sm:text-base">
                Rank: {xp.levelName}
              </h3>
            </div>
            <p className="text-[11px] font-medium text-nb-ink-2">
              {xp.nextLevelName
                ? `${xp.xpToNext} XP away from ${xp.nextLevelName}`
                : 'Max Rank Reached!'}
            </p>
          </div>
        </div>

        <StickerBadge tone="neutral">{xp.totalXp.toLocaleString()} XP</StickerBadge>
      </div>

      <div className="mt-2.5">
        <InkProgressBar value={xp.progressPercent} color={xp.badgeColor} className="h-2" />
      </div>
    </PaperCard>
  );
}
