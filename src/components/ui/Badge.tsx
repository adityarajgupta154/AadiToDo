import type { HTMLAttributes, ReactNode } from 'react';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export type BadgeVariant =
  | 'default'
  | 'red'
  | 'gold'
  | 'yellow'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  month?: MonthNumber;
  sticker?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:
    'bg-gray-100 text-ink border-[1.5px] border-[#1F2430]/20 dark:bg-white/10 dark:text-gray-100 dark:border-white/20',
  red: 'bg-month-1-tint text-brand-red-deep border-[1.5px] border-[#1F2430]/25 dark:border-red-400/45 dark:text-red-200',
  gold: 'bg-month-2-tint text-[#925800] border-[1.5px] border-[#1F2430]/25 dark:border-amber-400/45 dark:text-amber-200',
  yellow:
    'bg-[#FEF08A] text-[#713F12] border-[1.5px] border-[#1F2430]/25 dark:bg-yellow-500/20 dark:text-yellow-200 dark:border-yellow-400/50',
  success:
    'bg-month-5-tint text-[#1D6F34] border-[1.5px] border-[#1F2430]/25 dark:border-emerald-400/45 dark:text-emerald-200',
  warning:
    'bg-amber-50 text-amber-800 border-[1.5px] border-[#1F2430]/25 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-400/45',
  danger:
    'bg-red-50 text-brand-red-deep border-[1.5px] border-[#1F2430]/25 dark:bg-red-950/70 dark:text-red-200 dark:border-red-400/45',
  info: 'bg-month-3-tint text-[#1E4E9A] border-[1.5px] border-[#1F2430]/25 dark:border-blue-400/45 dark:text-blue-200',
};

export function Badge({
  variant = 'default',
  month,
  sticker = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const colorClasses = month
    ? `${MONTH_THEMES[month].tintClass} border-[1.5px] ${MONTH_THEMES[month].borderClass} text-ink`
    : VARIANT_CLASSES[variant];

  return (
    <span
      className={`toy-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold leading-tight ${colorClasses} ${
        sticker ? 'comic-sticker-sm' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
