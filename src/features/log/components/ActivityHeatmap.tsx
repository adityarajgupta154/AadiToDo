import { useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '@/components/ui';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { build24WeekHeatmap, type DayActivity, type HeatmapCell } from '@/utils/studyStats';

interface ActivityHeatmapProps {
  startDate: string;
  activityMap: Map<string, DayActivity>;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}

const LEVEL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-gray-100 border-gray-200/80',
  1: 'bg-[#FAD2D8] border-[#F3AEBA]',
  2: 'bg-[#F18D9B] border-[#E76B7E]',
  3: 'bg-[#E53950] border-[#D7263D]',
  4: 'bg-[#B3122A] border-[#8E0E21]',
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
    <Card accent="red" radius="md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-extrabold text-ink">
            24-Week Activity Heatmap
          </h2>
          <p className="text-xs text-ink-muted">
            Tap or hover any day square to inspect or log study hours, tasks, and DSA solved.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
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

      <div ref={scrollWrapRef} className="mt-4 overflow-x-auto pb-2">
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
                    className={`h-5 w-5 rounded-[4px] border transition-transform hover:scale-115 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red sm:h-3.5 sm:w-3.5 sm:rounded-[3px] ${
                      reduced ? '' : 'heatmap-cell-pop'
                    } ${LEVEL_CLASSES[cell.activity.level]} ${isSelected ? 'ring-2 ring-ink ring-offset-1' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {inspectCell && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-poster-pink/60 px-3 py-2 text-xs">
          <span className="font-bold text-ink">
            {inspectCell.date} · Week {inspectCell.weekIndex}
          </span>
          <span className="tabular-nums text-ink-muted">
            <strong className="text-ink">{inspectCell.activity.hoursStudied}h</strong> studied ·{' '}
            <strong className="text-ink">{inspectCell.activity.tasksCompleted}</strong> tasks ·{' '}
            <strong className="text-ink">{inspectCell.activity.dsaSolved}</strong> DSA solved
          </span>
        </div>
      )}
    </Card>
  );
}
