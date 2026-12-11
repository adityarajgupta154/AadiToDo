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
      ? { background: 'linear-gradient(90deg, #F59E0B 0%, #86D18B 55%, #3B82F6 100%)' }
      : variant === 'poster'
        ? { background: 'linear-gradient(90deg, #D7263D 0%, #F5B301 100%)' }
        : { backgroundColor: MONTH_THEMES[month].accentHex };

  const heightClass = size === 'sm' ? 'h-2.5' : 'h-3.5';

  return (
    <div className={`w-full ${className}`}>
      {(showLabel || label) && (
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-ink-muted">
          <span>{label}</span>
          {showLabel && <span className="toy-stat-number tabular-nums text-ink">{pct}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
        className={`toy-progress-track w-full overflow-hidden rounded-full bg-gray-200/85 dark:bg-white/10 ${heightClass}`}
      >
        <motion.div
          className="toy-progress-tube h-full w-full origin-left rounded-full"
          initial={reduced ? { scaleX: pct / 100 } : { scaleX: 0 }}
          animate={{ scaleX: pct / 100 }}
          transition={reduced ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={fillStyle}
        />
      </div>
    </div>
  );
}
