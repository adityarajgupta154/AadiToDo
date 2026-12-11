import { useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { useTilt } from '@/motion/hooks';
import { useMotion } from '@/motion/useMotion';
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
 * Interactive 3D perspective tilt + specular glare wrapper using pointer on desktop
 * and gyroscope on mobile (permission requested on tap). Inert in Off / reduced-motion.
 */
export function TiltCard({
  children,
  enableGlare = true,
  className = '',
}: {
  children: ReactNode;
  enableGlare?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';
  const { tilt, permissionState, requestOrientationPermission } = useTilt(ref, {
    maxTilt: isOff ? 0 : level === 'lite' ? 3 : 6,
    enableDeviceOrientation: !isOff,
  });

  if (isOff) {
    return <div className={className}>{children}</div>;
  }

  const glareX = Math.max(10, Math.min(90, 50 + tilt.rotateY * 5.5));
  const glareY = Math.max(10, Math.min(90, 50 - tilt.rotateX * 5.5));
  const glareActive = enableGlare && level === 'full' && (Math.abs(tilt.rotateX) > 0.25 || Math.abs(tilt.rotateY) > 0.25);

  return (
    <div
      ref={ref}
      onClick={() => {
        if (permissionState === 'prompt') {
          void requestOrientationPermission();
        }
      }}
      className={`relative transition-transform duration-150 ease-out ${className}`}
    >
      {children}
      {enableGlare && level === 'full' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: glareActive ? 0.24 : 0,
            background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%)`,
          }}
        />
      )}
    </div>
  );
}
