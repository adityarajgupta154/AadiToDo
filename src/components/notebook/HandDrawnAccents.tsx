// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3BRYK2WERM
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { WashiTape, type PaperTint } from './PaperPrimitives';

export function HandDrawnUnderline({
  className = '',
  color = 'var(--marker-red)',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 12"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-2.5 w-full ${className}`}
      fill="none"
    >
      <path
        d="M3 8.5C58 3.2 146 2.6 217 7.8"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.72"
        style={{ '--nb-stroke-len': '230' } as CSSProperties}
        className="nb-draw-stroke"
      />
    </svg>
  );
}

export function HandDrawnCircle({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex items-center justify-center px-2 py-0.5 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 48"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full text-nb-red/75"
        fill="none"
      >
        <path
          d="M12 24C10 10 38 4 68 5C102 6 114 16 112 27C110 39 80 44 50 43C18 42 8 34 12 22"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative z-10">{children}</span>
    </span>
  );
}

export function HandDrawnArrow({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 24"
      className={`pointer-events-none h-5 w-10 text-nb-ink/65 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 14c12-6 25-6 38-2" />
      <path d="M35 7l7 5-6 6" />
    </svg>
  );
}

export type DoodleKind = 'star' | 'check' | 'lightbulb' | 'brackets' | 'laptop' | 'book';

export function Doodle({
  kind,
  className = 'h-5 w-5 text-nb-ink/75',
}: {
  kind: DoodleKind;
  className?: string;
}) {
  if (kind === 'star') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.7 19.7l1.1-6.1-4.5-4.2 6.1-.8z" />
      </svg>
    );
  }
  if (kind === 'check') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12.5l5.2 5.2L20 6.5" />
      </svg>
    );
  }
  if (kind === 'lightbulb') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.3 1 2.1h5c0-.8.3-1.6 1-2.1A6 6 0 0 0 12 3z" />
      </svg>
    );
  }
  if (kind === 'brackets') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 5L3 12l5 7M16 5l5 7-5 7" />
      </svg>
    );
  }
  if (kind === 'laptop') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="5" width="16" height="11" rx="1.5" />
        <path d="M2 19h20" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6.5C4 5.1 5.1 4 6.5 4H12v16H6.5A2.5 2.5 0 0 0 4 22V6.5zM20 6.5C20 5.1 18.9 4 17.5 4H12v16h5.5A2.5 2.5 0 0 1 20 22V6.5z" />
    </svg>
  );
}

export interface StickyNoteProps extends HTMLAttributes<HTMLDivElement> {
  tint?: Exclude<PaperTint, 'paper' | 'paper-2'>;
  tilt?: -2 | -1 | 0 | 1 | 2;
  tape?: boolean;
  pin?: boolean;
  children: ReactNode;
}

const STICKY_BG: Record<NonNullable<StickyNoteProps['tint']>, string> = {
  yellow: 'bg-[var(--tint-yellow)]',
  sticky: 'bg-[var(--tint-sticky)]',
  sage: 'bg-[var(--tint-sage)]',
  sky: 'bg-[var(--tint-sky)]',
  rose: 'bg-[var(--tint-rose)]',
  lavender: 'bg-[var(--tint-lavender)]',
};

const TILT_MAP = {
  '-2': '-rotate-2',
  '-1': '-rotate-1',
  '0': 'rotate-0',
  '1': 'rotate-1',
  '2': 'rotate-2',
};

export function StickyNote({
  tint = 'sticky',
  tilt = 1,
  tape = false,
  pin = false,
  children,
  className = '',
  ...rest
}: StickyNoteProps) {
  return (
    <div
      className={`nb-sticky-wobble relative rounded-[4px] border-[1.25px] border-nb-ink/85 p-3.5 text-nb-ink notebook-shadow ${STICKY_BG[tint]} ${TILT_MAP[String(tilt) as keyof typeof TILT_MAP]} ${className}`}
      {...rest}
    >
      {tape && <WashiTape className="absolute -top-2 left-1/2 -translate-x-1/2" />}
      {pin && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border border-nb-ink/60 bg-nb-red shadow-sm"
        />
      )}
      {children}
    </div>
  );
}

export function NotebookSectionHeading({
  title,
  subtitle,
  rightSlot,
  underlineColor,
  className = '',
}: {
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  underlineColor?: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <div className="inline-block max-w-full">
          <h1 className="font-hand text-[32px] font-bold leading-tight text-nb-ink sm:text-[40px]">
            {title}
          </h1>
          <HandDrawnUnderline color={underlineColor} className="-mt-0.5 max-w-[240px]" />
        </div>
        {subtitle && <p className="mt-1 text-sm font-medium text-nb-ink-2">{subtitle}</p>}
      </div>
      {rightSlot && <div className="flex flex-wrap items-center gap-2">{rightSlot}</div>}
    </div>
  );
}
