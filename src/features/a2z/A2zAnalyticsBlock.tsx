// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-HHABXITUJ3
import { memo, useMemo, useState } from 'react';
import { BarChart3, ChevronDown } from 'lucide-react';
import { Card } from '@/components/ui';
import {
  computeA2zHeatmap12Weeks,
  computeA2zSectionChartData,
  computeLevelBreakdown,
} from '@/data/a2z/selectors';
import type { A2zProgressSectionDoc, A2zSheet } from '@/data/a2z/types';

export interface A2zAnalyticsBlockProps {
  sheet: A2zSheet;
  progressBySection: Record<string, A2zProgressSectionDoc | undefined>;
}

const HEATMAP_COLOR_MAP: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-gray-200/80 dark:bg-white/10',
  1: 'bg-emerald-300 dark:bg-emerald-800',
  2: 'bg-emerald-500 dark:bg-emerald-600',
  3: 'bg-amber-400 dark:bg-amber-500',
  4: 'bg-brand-red dark:bg-rose-500',
};

export const A2zAnalyticsBlock = memo(function A2zAnalyticsBlock({
  sheet,
  progressBySection,
}: A2zAnalyticsBlockProps) {
  const [expanded, setExpanded] = useState(true);

  const levels = useMemo(
    () => computeLevelBreakdown(sheet, progressBySection),
    [sheet, progressBySection]
  );

  const sectionData = useMemo(
    () => computeA2zSectionChartData(sheet, progressBySection),
    [sheet, progressBySection]
  );

  const heatmapCells = useMemo(
    () => computeA2zHeatmap12Weeks(progressBySection),
    [progressBySection]
  );

  const levelRows = [
    { label: 'Basic', ...levels.Basic, barClass: 'bg-emerald-500' },
    { label: 'Core', ...levels.Core, barClass: 'bg-amber-500' },
    { label: 'Pro', ...levels.Pro, barClass: 'bg-brand-red' },
  ];

  // Organize 84 days into 12 columns of 7 days
  const weeksCols = useMemo(() => {
    const cols = [];
    for (let w = 0; w < 12; w += 1) {
      cols.push(heatmapCells.slice(w * 7, w * 7 + 7));
    }
    return cols;
  }, [heatmapCells]);

  return (
    <Card accent="month3" radius="md" className="mt-6" data-testid="a2z-analytics-block">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
          <span className="font-display text-base font-extrabold text-ink">
            A2Z Sheet Analytics &amp; 12-Week Activity
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {/* Done by Level */}
          <div className="space-y-3">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted">
              Progress by Difficulty Tier
            </h3>
            <div className="space-y-2.5">
              {levelRows.map((row) => {
                const pct = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-ink">{row.label}</span>
                      <span className="tabular-nums text-ink-muted">
                        {row.done} / {row.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200/85 dark:bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 12-week activity heatmap */}
            <div className="pt-2">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                  12-Week A2Z Activity
                </h3>
                <span className="text-[11px] font-semibold text-ink-muted">
                  {heatmapCells.reduce((acc, c) => acc + c.count, 0)} solved
                </span>
              </div>
              <div
                className="flex items-center gap-1 overflow-x-auto pb-1"
                role="img"
                aria-label="12-week A2Z problem solving activity heatmap"
              >
                {weeksCols.map((col, wIdx) => (
                  <div key={wIdx} className="flex flex-col gap-1">
                    {col.map((cell) => (
                      <span
                        key={cell.dateKey}
                        title={`${cell.dateKey}: ${cell.count} solved`}
                        className={`h-3.5 w-3.5 rounded-[4px] ${HEATMAP_COLOR_MAP[cell.intensity]}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Done by Section compact horizontal bar list */}
          <div className="space-y-2">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted">
              Completion Across 20 Sections
            </h3>
            <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {sectionData.map((sec) => (
                <div key={sec.sectionId} className="grid grid-cols-[1fr_72px] items-center gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="mb-0.5 flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-ink">{sec.title}</span>
                      <span className="shrink-0 tabular-nums text-[11px] font-bold text-ink-muted">
                        {sec.done}/{sec.total}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200/80 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-sky-500 transition-all duration-300"
                        style={{ width: `${sec.percent}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-right font-extrabold tabular-nums text-ink-muted">
                    {sec.percent}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
});
