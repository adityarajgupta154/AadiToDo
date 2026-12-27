// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-EH25D63S2Z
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
  default: 'bg-nb-paper-2 text-nb-ink border border-nb-border',
  red: 'bg-[var(--tint-rose)] text-[#8A2222] border border-nb-rose/70 dark:text-[#FCA5A5]',
  gold: 'bg-[var(--tint-yellow)] text-[#6B4A00] border border-nb-yellow/80 dark:text-[#FDE68A]',
  yellow: 'bg-[var(--tint-sticky)] text-[#5C3D00] border border-nb-yellow/90 dark:text-[#FEF08A]',
  success: 'bg-[var(--tint-sage)] text-[#1D4E2B] border border-nb-sage/80 dark:text-[#BBF7D0]',
  warning: 'bg-[var(--tint-yellow)] text-[#6B4A00] border border-nb-yellow/80 dark:text-[#FDE68A]',
  danger: 'bg-[var(--tint-rose)] text-[#8A2222] border border-nb-rose/80 dark:text-[#FCA5A5]',
  info: 'bg-[var(--tint-sky)] text-[#1B426E] border border-nb-sky/80 dark:text-[#BFDBFE]',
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
    ? `${MONTH_THEMES[month].tintClass} border ${MONTH_THEMES[month].borderClass} text-nb-ink`
    : VARIANT_CLASSES[variant];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-tight ${colorClasses} ${
        sticker ? 'shadow-xs' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
