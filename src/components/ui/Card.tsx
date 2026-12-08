import { useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useIsMobile } from '@/hooks/useResponsive';
import { MONTH_THEMES, type MonthNumber } from './monthThemes';

export type CardRadius = 'sm' | 'md' | 'lg';
export type CardAccent = 'none' | 'red' | 'gold' | `month${MonthNumber}`;

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  radius?: CardRadius;
  accent?: CardAccent;
  variant?: 'default' | 'sticker';
  tinted?: boolean;
  hoverable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const RADIUS_CLASSES: Record<CardRadius, string> = {
  sm: 'rounded-poster-sm',
  md: 'rounded-poster',
  lg: 'rounded-poster-lg',
};

const PADDING_CLASSES: Record<'none' | 'sm' | 'md' | 'lg', string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

const GLOW_COLORS: Record<CardAccent, string> = {
  none: 'rgba(31, 36, 48, 0.16)',
  red: 'var(--glow-month-1)',
  gold: 'var(--glow-month-2)',
  month1: 'var(--glow-month-1)',
  month2: 'var(--glow-month-2)',
  month3: 'var(--glow-month-3)',
  month4: 'var(--glow-month-4)',
  month5: 'var(--glow-month-5)',
  month6: 'var(--glow-month-6)',
};

function getSurfaceClasses(accent: CardAccent, tinted: boolean): string {
  if (accent === 'red') {
    return `${tinted ? 'bg-month-1-tint' : 'bg-white dark:bg-navy-card'} border-[#1F2430]/25 dark:border-red-400/40`;
  }
  if (accent === 'gold') {
    return `${tinted ? 'bg-month-2-tint' : 'bg-white dark:bg-navy-card'} border-[#1F2430]/25 dark:border-amber-400/45`;
  }
  if (accent.startsWith('month')) {
    const monthNum = Number(accent.replace('month', '')) as MonthNumber;
    const theme = MONTH_THEMES[monthNum];
    return `${tinted ? theme.tintClass : 'bg-white dark:bg-navy-card'} ${theme.borderClass}`;
  }
  return 'bg-white dark:bg-navy-card border-[#1F2430]/18 dark:border-navy-border';
}

export function Card({
  radius = 'md',
  accent = 'none',
  variant = 'default',
  tinted = false,
  hoverable = false,
  padding = 'md',
  className = '',
  style,
  children,
  ...props
}: CardProps) {
  const glowStyle: CSSProperties = {
    ...(hoverable ? ({ '--card-glow': GLOW_COLORS[accent] } as CSSProperties) : {}),
    ...style,
  };

  return (
    <div
      style={glowStyle}
      className={`toy-gloss-top ${RADIUS_CLASSES[radius]} ${getSurfaceClasses(accent, tinted)} ${PADDING_CLASSES[padding]} ${
        variant === 'sticker' ? 'toy-card-sticker' : 'toy-card'
      } ${
        hoverable ? 'card-hoverable transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Subtle desktop-only 3D perspective tilt wrapper (GPU transforms only).
 * Automatically inert on mobile viewports, touch devices, and prefers-reduced-motion.
 */
export function TiltCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    if (window.innerWidth < 1024 || !window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(-ny * 5);
    rawY.set(nx * 5);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (reduced || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: 900, rotateX, rotateY, transformStyle: 'preserve-3d' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
