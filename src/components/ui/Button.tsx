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
    'bg-ribbon-red text-white border-2 border-[#1F2430] shadow-sticker-sm comic-press hover:brightness-110 dark:border-amber-400/70 focus-visible:ring-brand-red/60',
  gold:
    'bg-month-2 text-ink font-bold border-2 border-[#1F2430] shadow-sticker-sm comic-press hover:brightness-105 dark:border-amber-300 focus-visible:ring-brand-gold/60',
  outline:
    'border-2 border-[#1F2430] bg-white text-ink shadow-sticker-sm comic-press hover:bg-month-1-tint dark:border-amber-400/60 dark:bg-[#1a2234] dark:text-gray-100 focus-visible:ring-brand-red/45',
  ghost:
    'bg-transparent text-ink hover:bg-black/5 active:scale-[0.97] active:opacity-85 dark:hover:bg-white/10 focus-visible:ring-brand-red/35',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] sm:min-h-0 sm:h-9 px-3.5 text-xs gap-1.5 rounded-2xl',
  md: 'min-h-[44px] sm:min-h-0 sm:h-10 px-4 text-sm gap-2 rounded-2xl',
  lg: 'min-h-[48px] px-5 text-base gap-2 rounded-[20px]',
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
