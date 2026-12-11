import { useId } from 'react';
import { m as motion, useReducedMotion } from 'framer-motion';
import { CountUp } from './MotionPrimitives';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  month?: MonthNumber;
  label?: string;
  sublabel?: string;
  className?: string;
}

export function ProgressRing({
  value,
  size = 96,
  strokeWidth = 8,
  month,
  label,
  sublabel,
  className = '',
}: ProgressRingProps) {
  const gradId = useId();
  const reduced = useReducedMotion();
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const strokeUrl = month ? MONTH_THEMES[month].ringColor : `url(#${gradId})`;

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${pct}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        {!month && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D7263D" />
              <stop offset="55%" stopColor="#F5B301" />
              <stop offset="100%" stopColor="#34A853" />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-gray-200/90 dark:stroke-white/10"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeUrl}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={reduced ? { strokeDashoffset: dashOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={reduced ? { duration: 0 } : { duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`toy-stat-number font-display font-extrabold tabular-nums leading-none text-ink ${
            size <= 80 ? 'text-sm' : 'text-lg'
          }`}
        >
          {label ?? <CountUp value={pct} suffix="%" />}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] font-bold text-ink-muted">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
