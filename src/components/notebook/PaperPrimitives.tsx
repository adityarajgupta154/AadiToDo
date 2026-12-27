// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IJODSYUOV7
import type { HTMLAttributes, ReactNode } from 'react';

export type PaperTint = 'paper' | 'paper-2' | 'yellow' | 'sticky' | 'sage' | 'sky' | 'rose' | 'lavender';

const TINT_CLASSES: Record<PaperTint, string> = {
  paper: 'bg-nb-paper',
  'paper-2': 'bg-nb-paper-2',
  yellow: 'bg-[var(--tint-yellow)]',
  sticky: 'bg-[var(--tint-sticky)]',
  sage: 'bg-[var(--tint-sage)]',
  sky: 'bg-[var(--tint-sky)]',
  rose: 'bg-[var(--tint-rose)]',
  lavender: 'bg-[var(--tint-lavender)]',
};

export function SpiralBinding({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`notebook-spiral pointer-events-none hidden w-7 shrink-0 lg:block ${className}`}
    />
  );
}

export interface NotebookPageProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  showSpiral?: boolean;
}

export function NotebookPage({
  children,
  showSpiral = true,
  className = '',
  ...rest
}: NotebookPageProps) {
  return (
    <div
      className={`relative flex min-h-full w-full overflow-x-clip rounded-[14px] border border-nb-ink/20 bg-nb-paper notebook-shadow ${className}`}
      {...rest}
    >
      {showSpiral && <SpiralBinding />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export interface PaperSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  tint?: PaperTint;
  ruled?: boolean;
  graph?: boolean;
  stacked?: boolean;
  children: ReactNode;
}

export function PaperSurface({
  tint = 'paper',
  ruled = false,
  graph = false,
  stacked = false,
  children,
  className = '',
  ...rest
}: PaperSurfaceProps) {
  const pattern = ruled ? 'notebook-ruled' : graph ? 'notebook-graph' : TINT_CLASSES[tint];
  return (
    <div
      className={`rounded-[11px] border border-nb-border ${pattern} ${
        stacked ? 'notebook-stacked' : 'notebook-shadow'
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface PaperCardProps extends HTMLAttributes<HTMLDivElement> {
  tint?: PaperTint;
  hero?: boolean;
  stacked?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export function PaperCard({
  tint = 'paper',
  hero = false,
  stacked = false,
  padding = 'md',
  children,
  className = '',
  ...rest
}: PaperCardProps) {
  return (
    <div
      className={`rounded-[11px] ${TINT_CLASSES[tint]} ${
        hero ? 'border-[1.25px] border-nb-ink/85' : 'border border-nb-border'
      } ${stacked ? 'notebook-stacked' : 'notebook-shadow'} ${PADDING_MAP[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function RuledPaper({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={`notebook-ruled rounded-[10px] border border-nb-border p-4 leading-[28px] ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function GraphPaper({
  children,
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={`notebook-graph rounded-[10px] border border-nb-border p-4 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

export function WashiTape({
  color = 'yellow',
  className = '',
}: {
  color?: 'yellow' | 'rose' | 'sage' | 'sky' | 'lavender';
  className?: string;
}) {
  const colorMap = {
    yellow: 'bg-[var(--highlighter)]/75',
    rose: 'bg-[var(--rose)]/75',
    sage: 'bg-[var(--sage)]/75',
    sky: 'bg-[var(--sky)]/75',
    lavender: 'bg-[var(--lavender)]/75',
  };
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none inline-block h-4 w-16 -rotate-2 rounded-[2px] border border-nb-ink/25 ${colorMap[color]} ${className}`}
    />
  );
}

export function PaperClip({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 44"
      className={`pointer-events-none h-8 w-4 text-nb-ink/55 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <path d="M8 10v22a6 6 0 0 0 12 0V9a4 4 0 0 0-8 0v20a2 2 0 0 0 4 0V12" />
    </svg>
  );
}

export function TornLabel({
  children,
  tint = 'yellow',
  className = '',
}: {
  children: ReactNode;
  tint?: PaperTint;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 font-hand text-base font-bold text-nb-ink border border-nb-ink/25 ${TINT_CLASSES[tint]} ${className}`}
      style={{
        clipPath: 'polygon(2% 0%, 98% 2%, 100% 96%, 96% 100%, 4% 98%, 0% 92%)',
      }}
    >
      {children}
    </span>
  );
}

export function PaperBookmark({
  label = 'Current',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-b-[4px] bg-nb-red px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-sm ${className}`}
    >
      {label}
    </span>
  );
}
