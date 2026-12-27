// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WJMRY7EPMN
import { m as motion, useReducedMotion } from 'framer-motion';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: 'timetable' | 'poster' | 'month';
  month?: MonthNumber;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  variant = 'timetable',
  month = 1,
  size = 'md',
  showLabel = false,
  label,
  className = '',
}: ProgressBarProps) {
  const reduced = useReducedMotion();
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  const fillStyle =
    variant === 'timetable'
      ? { backgroundColor: '#A9C6E5' }
      : variant === 'poster'
        ? { backgroundColor: '#D94A4A' }
        : { backgroundColor: MONTH_THEMES[month].accentHex };

  const heightClass = size === 'sm' ? 'h-2' : 'h-2.5';

  return (
    <div className={`w-full ${className}`}>
      {(showLabel || label) && (
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-nb-ink-2">
          <span>{label}</span>
          {showLabel && <span className="font-mono font-semibold tabular-nums text-nb-ink">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
        className={`w-full overflow-hidden rounded-full border border-nb-ink/70 bg-nb-paper-2 ${heightClass}`}
      >
        <motion.div
          className="h-full w-full origin-left rounded-full"
          initial={reduced ? { scaleX: pct / 100 } : { scaleX: 0 }}
          animate={{ scaleX: pct / 100 }}
          transition={reduced ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={fillStyle}
        />
      </div>
    </div>
  );
}
