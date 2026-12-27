// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XF6CK3QKWG
import { Award, Check, Lock } from 'lucide-react';
import { EmblemA } from '@/components/layout/EmblemA';
import { MONTH_THEMES, type MonthNumber } from '@/components/ui/monthThemes';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { BADGE_CATALOG, type GamificationMetricsInput } from '@/utils/gamification';
import type { ProgressCounts } from '@/utils/progress';

/**
 * Static CSS/SVG 3D fallback for Hero 3D "A" logo (Lite/Off/No-WebGL).
 */
export function HeroLogoFallback3D({
  size = 84,
  onClick,
  label = 'Interactive 3D AI Roadmap Emblem',
}: {
  size?: number;
  onClick?: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="toy-pressable toy-pressable-red group relative inline-flex items-center justify-center rounded-3xl border-2 border-[#1F2430] bg-gradient-to-br from-[#EF3D56] via-[#D7263D] to-[#990E23] p-3 shadow-[0_6px_0_#7F091B,0_12px_22px_rgba(215,38,61,0.28)] dark:border-amber-400/80"
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-1.5 h-3 rounded-full bg-white/30"
      />
      <EmblemA size={Math.round(size * 0.56)} variant="on-red" />
    </button>
  );
}

/**
 * Static CSS 3D isometric stacked blocks fallback for the 6-Month Tower (Lite/Off/No-WebGL).
 */
export function MonthTowerFallback3D({
  monthProgress,
  currentMonth,
  onSelectMonth,
}: {
  monthProgress: Record<MonthNumber, ProgressCounts>;
  currentMonth: MonthNumber;
  onSelectMonth?: (month: MonthNumber) => void;
}) {
  return (
    <div
      className="flex flex-col-reverse items-center gap-1.5 py-2"
      aria-label="6-Month roadmap tower preview"
    >
      {SEED_MONTHS.map((m, idx) => {
        const mt = MONTH_THEMES[m.month];
        const prog = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };
        const isDone = prog.percent >= 100;
        const isCurrent = m.month === currentMonth;
        const isFuture = !isDone && m.month > currentMonth && prog.done === 0;
        const widthPct = 92 - idx * 6;

        return (
          <button
            key={m.month}
            type="button"
            onClick={() => onSelectMonth?.(m.month)}
            style={{
              width: `${widthPct}%`,
              backgroundColor: mt.accentHex,
              opacity: isFuture ? 0.55 : 1,
            }}
            className={`flex min-h-[38px] items-center justify-between rounded-xl border-2 border-[#1F2430] px-3 py-1 text-xs font-extrabold text-white shadow-[0_3px_0_rgba(31,36,48,0.45)] transition-transform hover:-translate-y-0.5 ${
              isCurrent ? 'ring-2 ring-amber-300 ring-offset-1' : ''
            }`}
          >
            <span className="truncate">
              M{m.month} · {m.theme.split('&')[0].trim()}
            </span>
            <span className="ml-2 inline-flex shrink-0 items-center gap-1 tabular-nums">
              {isDone && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
              {prog.percent}%
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Static CSS/SVG shelf fallback for 3D Trophy/Badge Shelf (Lite/Off/No-WebGL).
 */
export function TrophyShelfFallback3D({
  stats,
  earnedById,
  demoUnlockedIds,
}: {
  stats: GamificationMetricsInput;
  earnedById: Record<string, unknown>;
  demoUnlockedIds?: string[];
}) {
  return (
    <div className="rounded-2xl border-2 border-[#1F2430]/15 bg-gradient-to-b from-month-2-tint/70 to-amber-100/50 p-3 dark:border-amber-400/30 dark:from-[#1b2234] dark:to-[#121725]">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {BADGE_CATALOG.map((badge) => {
          const unlocked = demoUnlockedIds
            ? demoUnlockedIds.includes(badge.id)
            : Boolean(earnedById[badge.id]) || badge.check(stats);
          return (
            <div
              key={badge.id}
              title={`${badge.title} — ${unlocked ? 'Unlocked' : badge.requirementText}`}
              className={`flex h-11 w-11 items-center justify-center rounded-full border-2 ${
                unlocked
                  ? 'border-[#1F2430] bg-gradient-to-br from-[#FFE066] to-[#F5B301] text-[#1F2430] shadow-[0_3px_0_#996600]'
                  : 'border-dashed border-ink/25 bg-gray-200/70 text-ink-muted opacity-55 dark:border-white/20 dark:bg-white/5'
              }`}
            >
              {unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
            </div>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="mx-auto mt-2.5 h-2.5 w-11/12 rounded-full border-2 border-[#1F2430]/35 bg-[#D97706]/35 shadow-inner"
      />
    </div>
  );
}
