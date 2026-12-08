import type { HTMLAttributes, ReactNode } from 'react';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export type BadgeVariant =
  | 'default'
  | 'red'
  | 'gold'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  month?: MonthNumber;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:
    'bg-gray-100 text-ink border border-gray-200 dark:bg-white/10 dark:text-gray-100 dark:border-white/15',
  red: 'bg-month-1-tint text-brand-red-deep border border-poster-border dark:border-red-400/35 dark:text-red-200',
  gold: 'bg-month-2-tint text-[#925800] border border-[#F8DC88] dark:border-amber-400/35 dark:text-amber-200',
  success:
    'bg-month-5-tint text-[#1D6F34] border border-[#B7E4BC] dark:border-emerald-400/35 dark:text-emerald-200',
  warning:
    'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-400/35',
  danger:
    'bg-red-50 text-brand-red-deep border border-red-200 dark:bg-red-950/70 dark:text-red-200 dark:border-red-400/35',
  info: 'bg-month-3-tint text-[#1E4E9A] border border-[#B3D1FF] dark:border-blue-400/35 dark:text-blue-200',
};

export function Badge({
  variant = 'default',
  month,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const colorClasses = month
    ? `${MONTH_THEMES[month].tintClass} border ${MONTH_THEMES[month].borderClass} text-ink`
    : VARIANT_CLASSES[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-tight ${colorClasses} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
