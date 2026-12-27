// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DVFVDRRVN2
import { useEffect, useMemo, useRef, useState } from 'react';
import { PaperCard } from '@/components/notebook';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { build24WeekHeatmap, type DayActivity, type HeatmapCell } from '@/utils/studyStats';

interface ActivityHeatmapProps {
  startDate: string;
  activityMap: Map<string, DayActivity>;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-nb-paper-2 border-nb-line',
  1: 'bg-[var(--tint-sage)] border-nb-sage/60',
  2: 'bg-[#C4E1C5] border-[#8FB890] dark:bg-[#2A4C34] dark:border-[#4B7E58]',
  3: 'bg-[#86B889] border-[#5D9160] dark:bg-[#3A754A] dark:border-[#62A473]',
  4: 'bg-[#3C7B47] border-[#26542E] dark:bg-[#58A96B] dark:border-[#7CC68D]',
};

export function ActivityHeatmap({
  startDate,
  activityMap,
  selectedDate,
  onSelectDate,
}: ActivityHeatmapProps) {
  const reduced = usePrefersReducedMotion();
  const columns = useMemo(
    () => build24WeekHeatmap(startDate, activityMap),
    [startDate, activityMap]
  );
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll horizontally to the latest active/current week on mount
  useEffect(() => {
    const el = scrollWrapRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [columns.length]);

  const inspectCell = hovered ?? columns[columns.length - 1]?.[0] ?? columns[0]?.[0] ?? null;

  return (
    <PaperCard tint="paper" hero padding="md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-base font-bold text-nb-ink">
            24-Week Activity Heatmap
          </h2>
          <p className="text-xs text-nb-ink-2">
            Ink-stamp squares on graph paper — tap any day to inspect or edit.
          </p>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-nb-ink-2">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`h-3 w-3 rounded-[3px] border ${LEVEL_CLASSES[lvl]}`}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div ref={scrollWrapRef} className="notebook-graph mt-4 overflow-x-auto rounded-[10px] border border-nb-line p-3">
        <div className="inline-flex gap-1.5">
          {columns.map((weekCol, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              <span className="text-center text-[9px] font-bold tabular-nums text-ink-muted">
                {wIdx % 2 === 0 ? `W${wIdx + 1}` : ''}
              </span>
              {weekCol.map((cell, dIdx) => {
                const isSelected = selectedDate === cell.date;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onMouseEnter={() => setHovered(cell)}
                    onFocus={() => setHovered(cell)}
                    onClick={() => {
                      setHovered(cell);
                      onSelectDate?.(cell.date);
                    }}
                    style={
                      reduced
                        ? undefined
                        : { animationDelay: `${Math.min(480, (wIdx * 7 + dIdx) * 3)}ms` }
                    }
                    title={`${cell.date} (W${cell.weekIndex}): ${cell.activity.hoursStudied}h, ${cell.activity.tasksCompleted} tasks, ${cell.activity.dsaSolved} DSA`}
                    aria-label={`${cell.date}, Week ${cell.weekIndex}, ${cell.activity.hoursStudied} hours`}
                    className={`h-5 w-5 rounded-[4px] border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red sm:h-3.5 sm:w-3.5 sm:rounded-[3px] ${
                      reduced ? '' : 'nb-heatmap-stamp'
                    } ${LEVEL_CLASSES[cell.activity.level]} ${isSelected ? 'ring-2 ring-ink ring-offset-1' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {inspectCell && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-nb-line bg-nb-paper-2/75 px-3 py-2 text-xs">
          <span className="font-mono font-semibold text-nb-ink">
            {inspectCell.date} · W{inspectCell.weekIndex}
          </span>
          <span className="font-mono tabular-nums text-nb-ink-2">
            <strong className="text-nb-ink">{inspectCell.activity.hoursStudied}h</strong> ·{' '}
            <strong className="text-nb-ink">{inspectCell.activity.tasksCompleted}</strong> tasks ·{' '}
            <strong className="text-nb-ink">{inspectCell.activity.dsaSolved}</strong> DSA
          </span>
        </div>
      )}
    </PaperCard>
  );
}
