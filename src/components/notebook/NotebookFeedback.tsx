// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5ZT5M2J5GX
import type { ReactNode } from 'react';
import { Doodle, type DoodleKind } from './HandDrawnAccents';
import type { PaperTint } from './PaperPrimitives';

export function InkProgressBar({
  value,
  color = 'var(--marker-red)',
  className = '',
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2.5 w-full overflow-hidden rounded-full border border-nb-ink/40 bg-nb-paper-2 ${className}`}
    >
      <div
        className="h-full rounded-full transition-[width] duration-200 ease-out"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function InkRing({
  value,
  size = 64,
  label,
  className = '',
}: {
  value: number;
  size?: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--marker-red)"
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-hand text-base font-bold text-nb-ink">
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

export function CheckStamp({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-[1.25px] border-nb-ink/80 ${
        checked ? 'bg-[var(--tint-sage)] text-[#1F3A22] dark:text-[#CBE7CD]' : 'bg-nb-paper'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path className="animate-ink-draw" d="M4 10.5l4 4 8-8.5" />
        </svg>
      )}
    </span>
  );
}

const STAT_TINTS: Record<PaperTint, string> = {
  paper: 'bg-nb-paper',
  'paper-2': 'bg-nb-paper-2',
  yellow: 'bg-[var(--tint-yellow)]',
  sticky: 'bg-[var(--tint-sticky)]',
  sage: 'bg-[var(--tint-sage)]',
  sky: 'bg-[var(--tint-sky)]',
  rose: 'bg-[var(--tint-rose)]',
  lavender: 'bg-[var(--tint-lavender)]',
};

export function StatTile({
  value,
  label,
  tint = 'sky',
  className = '',
}: {
  value: string | number;
  label: string;
  tint?: PaperTint;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[11px] border-[1.25px] border-nb-ink/85 px-3 py-2.5 text-center notebook-shadow ${STAT_TINTS[tint]} ${className}`}
    >
      <div className="font-hand text-[28px] font-bold leading-none text-nb-ink sm:text-[32px]">
        {value}
      </div>
      <div className="mt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-nb-ink-2">
        {label}
      </div>
    </div>
  );
}

export function NotebookSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-nb-ink/35 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-[16px] border-[1.25px] border-nb-ink/85 bg-nb-paper p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] notebook-shadow sm:rounded-[14px] sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between border-b border-nb-line pb-2.5">
          <h2 className="font-heading text-lg font-bold text-nb-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function NotebookToast({
  message,
  tone = 'sticky',
}: {
  message: string;
  tone?: 'sticky' | 'sage' | 'rose';
}) {
  return (
    <div
      role="status"
      className={`rounded-[6px] border-[1.25px] border-nb-ink/85 px-3.5 py-2 text-xs font-semibold text-nb-ink notebook-shadow ${STAT_TINTS[tone]}`}
    >
      {message}
    </div>
  );
}

export function MascotNote({
  message,
  mascot,
  className = '',
}: {
  message: string;
  mascot?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center gap-3 rounded-[10px] border border-nb-ink/75 bg-[var(--tint-sticky)] p-3 text-xs font-medium text-nb-ink ${className}`}
    >
      {mascot}
      <p className="font-hand text-base font-semibold leading-snug">{message}</p>
    </div>
  );
}

export function NotebookEmptyState({
  title,
  description,
  doodle = 'lightbulb',
  action,
}: {
  title: string;
  description: string;
  doodle?: DoodleKind;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[11px] border border-dashed border-nb-border bg-nb-paper-2/60 px-6 py-8 text-center">
      <Doodle kind={doodle} className="mb-2 h-8 w-8 text-nb-ink/60" />
      <h3 className="font-hand text-2xl font-bold text-nb-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-nb-ink-2">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
