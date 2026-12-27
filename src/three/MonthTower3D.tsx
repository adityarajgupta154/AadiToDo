// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-553KH4NCLF
import { useNavigate } from 'react-router-dom';
import { MONTH_THEMES, type MonthNumber } from '@/components/ui/monthThemes';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import type { ProgressCounts } from '@/utils/progress';
import { MonthTowerFallback3D } from './Fallbacks3D';
import { LazyThreeGate } from './webglSupport';

const LazyMonthTower3DScene = lazyWithRetry(() => import('./scenes/MonthTower3DScene'));

export interface MonthTower3DProps {
  monthProgress: Record<MonthNumber, ProgressCounts>;
  currentMonth: MonthNumber;
  height?: number;
  onSelectMonth?: (month: MonthNumber) => void;
  className?: string;
}

/**
 * Interactive 6-Month 3D spiral tower (completed blocks glow, active block pulses, upcoming blocks translucent).
 * Clicking a block or quick pill navigates to `/month/:n`. Degrades to CSS 3D stacked blocks in Lite/Off/no-WebGL.
 */
export function MonthTower3D({
  monthProgress,
  currentMonth,
  height = 230,
  onSelectMonth,
  className = '',
}: MonthTower3DProps) {
  const navigate = useNavigate();
  const handleSelect = (month: MonthNumber) => {
    if (onSelectMonth) onSelectMonth(month);
    else navigate(`/month/${month}`);
  };

  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      <LazyThreeGate
        fallback={
          <MonthTowerFallback3D
            monthProgress={monthProgress}
            currentMonth={currentMonth}
            onSelectMonth={handleSelect}
          />
        }
      >
        {({ active, isMobile, maxDpr }) => (
          <div className="min-w-0 max-w-full">
            <div style={{ height }} className="w-full max-w-full overflow-hidden rounded-2xl bg-poster-pink/35 dark:bg-white/[0.03]">
              <LazyMonthTower3DScene
                active={active}
                isMobile={isMobile}
                maxDpr={maxDpr}
                monthProgress={monthProgress}
                currentMonth={currentMonth}
                onSelectMonth={handleSelect}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              {SEED_MONTHS.map((m) => {
                const mt = MONTH_THEMES[m.month];
                const prog = monthProgress[m.month] ?? { done: 0, total: 24, percent: 0 };
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => handleSelect(m.month)}
                    style={{ borderColor: mt.accentHex }}
                    className={`min-h-[34px] rounded-full border-2 px-2.5 text-[11px] font-extrabold transition-colors ${
                      m.month === currentMonth
                        ? 'bg-white text-ink shadow-sticker-sm dark:bg-[#19202e]'
                        : 'bg-white/75 text-ink-muted hover:text-ink dark:bg-white/5'
                    }`}
                  >
                    M{m.month} · {prog.percent}%
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </LazyThreeGate>
    </div>
  );
}
