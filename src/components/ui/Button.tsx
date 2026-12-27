// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-NQ553ON2NX
import { useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'gold' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-nb-red text-white border-[1.25px] border-nb-ink/85 hover:opacity-95 focus-visible:ring-nb-ink/50',
  gold:
    'bg-[var(--tint-sticky)] text-nb-ink font-semibold border-[1.25px] border-nb-ink/85 hover:bg-nb-yellow focus-visible:ring-nb-ink/50',
  outline:
    'bg-nb-paper text-nb-ink border border-nb-ink/35 hover:bg-nb-paper-2 focus-visible:ring-nb-ink/40',
  ghost:
    'bg-transparent text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink focus-visible:ring-nb-ink/30',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-0 sm:h-9 px-3.5 text-xs gap-1.5 rounded-[10px]',
  md: 'min-h-[44px] sm:min-h-0 sm:h-10 px-4 text-sm gap-2 rounded-[10px]',
  lg: 'min-h-[48px] px-5 text-base gap-2 rounded-[10px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  className = '',
  children,
  type = 'button',
  onPointerDown,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (isDisabled) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const item: RippleItem = {
      id: Date.now() + Math.random(),
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setRipples((prev) => [...prev.slice(-2), item]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== item.id));
    }, 520);
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onPointerDown={handlePointerDown}
      className={`relative inline-flex items-center justify-center overflow-hidden font-semibold transition-[transform,filter,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="btn-ripple pointer-events-none absolute h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current opacity-20"
          style={{ left: r.x, top: r.y }}
        />
      ))}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : leftIcon}
      <span className="relative z-[1] inline-flex items-center gap-1.5">{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
