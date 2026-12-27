// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4TUB2GA5SW
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';

export interface MarkerButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'highlighter' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const BTN_VARIANT = {
  primary: 'bg-nb-red text-white border-[1.25px] border-nb-ink/85 hover:opacity-95',
  secondary: 'bg-nb-paper text-nb-ink border border-nb-ink/35 hover:bg-nb-paper-2',
  highlighter:
    'bg-[var(--tint-sticky)] text-nb-ink border-[1.25px] border-nb-ink/85 hover:bg-nb-yellow',
  ghost: 'bg-transparent text-nb-ink-2 border border-transparent hover:bg-nb-paper-2 hover:text-nb-ink',
};

const BTN_SIZE = {
  sm: 'min-h-[38px] px-3 py-1.5 text-xs',
  md: 'min-h-[44px] px-4 py-2 text-sm',
  lg: 'min-h-[48px] px-5 py-2.5 text-base',
};

export function MarkerButton({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  children,
  className = '',
  ...rest
}: MarkerButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${BTN_VARIANT[variant]} ${BTN_SIZE[size]} ${className}`}
      {...rest}
    >
      {leftIcon}
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</span>
      {rightIcon}
    </button>
  );
}

export function PaperInput({
  className = '',
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`min-h-[44px] w-full rounded-[10px] border border-nb-border bg-nb-paper px-3 py-2 text-base text-nb-ink placeholder:text-nb-ink-2/70 focus:border-nb-ink focus:outline-none focus:ring-2 focus:ring-nb-ink/15 sm:text-sm ${className}`}
      {...rest}
    />
  );
}

export function PaperSelect({
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`min-h-[44px] rounded-[10px] border border-nb-border bg-nb-paper px-3 py-2 text-base text-nb-ink focus:border-nb-ink focus:outline-none focus:ring-2 focus:ring-nb-ink/15 sm:text-sm ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

export function PaperToggle({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-nb-ink/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink ${
        checked ? 'bg-nb-red' : 'bg-nb-paper-2'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full border border-nb-ink/70 bg-nb-paper transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function PaperCheckbox({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  id?: string;
}) {
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-nb-ink">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-[1.25px] border-nb-ink/80 transition-colors ${
          checked ? 'bg-[var(--tint-sage)] text-nb-ink' : 'bg-nb-paper'
        }`}
      >
        {checked && (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path className="animate-ink-draw" d="M4 10.5l4 4 8-8.5" />
          </svg>
        )}
      </span>
      {label && <span>{label}</span>}
    </label>
  );
}

export function PaperRadio({
  checked,
  onChange,
  label,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  name: string;
}) {
  return (
    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-nb-ink">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className="flex h-4 w-4 items-center justify-center rounded-full border border-nb-ink/80 bg-nb-paper"
      >
        {checked && <span className="h-2 w-2 rounded-full bg-nb-red" />}
      </span>
      <span>{label}</span>
    </label>
  );
}

export function PaperChip({
  active = false,
  onClick,
  children,
  className = '',
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
        active
          ? 'border-nb-ink/85 bg-nb-red text-white'
          : 'border-nb-border bg-nb-paper text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export type StickerTone = 'neutral' | 'sage' | 'yellow' | 'rose' | 'sky' | 'lavender' | 'red';

const STICKER_TONES: Record<StickerTone, string> = {
  neutral: 'bg-nb-paper-2 text-nb-ink border-nb-border',
  sage: 'bg-[var(--tint-sage)] text-[#1F3A22] dark:text-[#CBE7CD] border-nb-sage',
  yellow: 'bg-[var(--tint-yellow)] text-[#4A3B12] dark:text-[#F5E0A0] border-nb-yellow',
  rose: 'bg-[var(--tint-rose)] text-[#641F26] dark:text-[#F5BDC2] border-nb-rose',
  sky: 'bg-[var(--tint-sky)] text-[#1D3B5E] dark:text-[#C4DEF8] border-nb-sky',
  lavender: 'bg-[var(--tint-lavender)] text-[#3C2863] dark:text-[#DCCFFB] border-nb-lavender',
  red: 'bg-nb-red text-white border-nb-ink/80',
};

export function StickerBadge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: StickerTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${STICKER_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PaperTab({
  active,
  label,
  sublabel,
  tone = 'yellow',
  onClick,
}: {
  active: boolean;
  label: string;
  sublabel?: string;
  tone?: 'yellow' | 'rose' | 'sage' | 'sky' | 'lavender';
  onClick: () => void;
}) {
  const activeBg = {
    yellow: 'bg-[var(--tint-sticky)]',
    rose: 'bg-[var(--tint-rose)]',
    sage: 'bg-[var(--tint-sage)]',
    sky: 'bg-[var(--tint-sky)]',
    lavender: 'bg-[var(--tint-lavender)]',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-selected={active}
      role="tab"
      className={`flex min-h-[44px] shrink-0 flex-col items-start rounded-t-[10px] border border-b-0 px-3.5 py-2 text-left transition-colors ${
        active
          ? `${activeBg[tone]} border-nb-ink/85 text-nb-ink`
          : 'border-nb-border bg-nb-paper-2/75 text-nb-ink-2 hover:bg-nb-paper'
      }`}
    >
      <span className="font-heading text-xs font-bold">{label}</span>
      {sublabel && <span className="font-mono text-[10px] text-nb-ink-2">{sublabel}</span>}
    </button>
  );
}

export function NotebookTabs({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex items-end gap-1.5 overflow-x-auto border-b border-nb-ink/30 ${className}`}
    >
      {children}
    </div>
  );
}

export function PaperTable({
  headers,
  children,
  className = '',
}: {
  headers: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-[10px] border border-nb-border bg-nb-paper ${className}`}>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-nb-border bg-nb-paper-2 font-mono text-[11px] uppercase tracking-wider text-nb-ink-2">
            {headers.map((h) => (
              <th key={h} className="px-3 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-nb-line">{children}</tbody>
      </table>
    </div>
  );
}
