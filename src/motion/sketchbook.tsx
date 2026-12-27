// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LLJG4RE6US
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { m as motion } from 'framer-motion';
import { NOTEBOOK_DURATIONS, NOTEBOOK_EASINGS } from './tokens';
import { useInView } from './hooks';
import { useMotionLevel } from './useMotion';

/* -------------------------------------------------------------------------- */
/* Hand-drawn SVG Strokes (stroke-dashoffset draw-in once on scroll into view) */
/* -------------------------------------------------------------------------- */

export function DrawUnderline({
  color = 'var(--marker-red)',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const { isInView } = useInView(ref, { once: true });
  const level = useMotionLevel();
  const active = isInView && level !== 'off';

  return (
    <span ref={ref} className={`pointer-events-none block w-full ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 220 12"
        preserveAspectRatio="none"
        className="block h-2.5 w-full"
        fill="none"
      >
        <path
          d="M3 8.5C58 3.2 146 2.6 217 7.8"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.78"
          style={{ '--nb-stroke-len': '230' } as CSSProperties}
          className={active ? 'nb-draw-stroke' : ''}
        />
      </svg>
    </span>
  );
}

export function DrawCircle({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const { isInView } = useInView(ref, { once: true });
  const level = useMotionLevel();
  const active = isInView && level !== 'off';

  return (
    <span ref={ref} className={`relative inline-flex items-center justify-center px-2 py-0.5 ${className}`}>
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
          style={{ '--nb-stroke-len': '280' } as CSSProperties}
          className={active ? 'nb-draw-stroke' : ''}
        />
      </svg>
      <span className="relative z-10">{children}</span>
    </span>
  );
}

export function DrawArrow({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const { isInView } = useInView(ref, { once: true });
  const level = useMotionLevel();
  const active = isInView && level !== 'off';

  return (
    <span ref={ref} className={`pointer-events-none inline-block ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 48 24"
        className="h-5 w-10 text-nb-ink/65"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M3 14c12-6 25-6 38-2"
          style={{ '--nb-stroke-len': '50' } as CSSProperties}
          className={active ? 'nb-draw-stroke' : ''}
        />
        <path
          d="M35 7l7 5-6 6"
          style={{ '--nb-stroke-len': '22' } as CSSProperties}
          className={active ? 'nb-draw-stroke' : ''}
        />
      </svg>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Handwritten Count-Up & Ink-Fill Bars / Rings                               */
/* -------------------------------------------------------------------------- */

export function CountUpNumber({
  value,
  suffix = '',
  decimals = 0,
  className = '',
}: {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const level = useMotionLevel();
  const [shown, setShown] = useState(level === 'off' ? value : 0);

  useEffect(() => {
    if (level === 'off') return;
    let raf = 0;
    const duration = level === 'lite' ? 280 : 480;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [level, value]);

  const display = level === 'off' ? value : shown;
  return (
    <span className={`tabular-nums ${className}`}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function InkFillBar({
  value,
  color = 'var(--marker-red)',
  className = '',
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  const level = useMotionLevel();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2.5 w-full overflow-hidden rounded-full border border-nb-ink/40 bg-nb-paper-2 ${className}`}
    >
      <motion.div
        initial={level === 'off' ? { scaleX: clamped / 100 } : { scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={
          level === 'off'
            ? { duration: 0 }
            : { duration: level === 'lite' ? 0.25 : 0.45, ease: NOTEBOOK_EASINGS.paperSettle }
        }
        style={{ originX: 0, backgroundColor: color }}
        className="h-full w-full rounded-full"
      />
    </div>
  );
}

export function InkFillRing({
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
  const level = useMotionLevel();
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
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--marker-red)"
          strokeWidth={stroke}
          strokeDasharray={circ}
          initial={level === 'off' ? { strokeDashoffset: offset } : { strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={
            level === 'off'
              ? { duration: 0 }
              : { duration: level === 'lite' ? 0.28 : 0.55, ease: NOTEBOOK_EASINGS.paperSettle }
          }
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute font-hand text-base font-bold text-nb-ink">
        {label ?? <CountUpNumber value={Math.round(clamped)} suffix="%" />}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* CheckStampAnimated, StickyDrop, PaperLift, XpPop                           */
/* -------------------------------------------------------------------------- */

export function CheckStampAnimated({
  checked,
  className = '',
}: {
  checked: boolean;
  className?: string;
}) {
  const level = useMotionLevel();
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={
        checked && level !== 'off'
          ? { scale: [0.82, 1.12, 1] }
          : { scale: 1 }
      }
      transition={
        level === 'off'
          ? { duration: 0 }
          : { duration: NOTEBOOK_DURATIONS.stamp, ease: NOTEBOOK_EASINGS.paperSettle }
      }
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full border-[1.25px] border-nb-ink/80 ${
        checked ? 'bg-[var(--tint-sage)] text-[#1F3A22] dark:text-[#CBE7CD]' : 'bg-nb-paper'
      } ${className}`}
    >
      {checked && (
        <svg
          viewBox="0 0 20 20"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path className={level === 'off' ? '' : 'animate-ink-draw'} d="M4 10.5l4 4 8-8.5" />
        </svg>
      )}
    </motion.span>
  );
}

export function StickyDrop({
  children,
  tilt = -1,
  className = '',
}: {
  children: ReactNode;
  tilt?: number;
  className?: string;
}) {
  const level = useMotionLevel();
  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={
        level === 'lite'
          ? { opacity: 0.4, y: -6 }
          : { opacity: 0, y: -12, rotate: tilt - 2.5, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, rotate: level === 'full' ? tilt : 0, scale: 1 }}
      transition={{ duration: level === 'lite' ? 0.16 : NOTEBOOK_DURATIONS.sticky, ease: NOTEBOOK_EASINGS.paperSettle }}
      className={`nb-sticky-wobble ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function PaperLift({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const level = useMotionLevel();
  return <div className={`${level === 'off' ? '' : 'nb-paper-lift'} ${className}`}>{children}</div>;
}

export function XpPop({
  label = '+10 XP',
  triggerKey,
  className = '',
}: {
  label?: string;
  triggerKey: number | string;
  className?: string;
}) {
  const level = useMotionLevel();
  if (level === 'off') return null;

  return (
    <motion.span
      key={triggerKey}
      aria-hidden="true"
      initial={{ opacity: 1, y: 0, scale: 0.92 }}
      animate={{ opacity: 0, y: -26, scale: 1.08 }}
      transition={{ duration: level === 'lite' ? 0.45 : 0.72, ease: NOTEBOOK_EASINGS.paperSettle }}
      className={`pointer-events-none select-none font-hand text-xl font-bold text-nb-red ${className}`}
    >
      {label}
    </motion.span>
  );
}

/* -------------------------------------------------------------------------- */
/* SketchLoader, LineBoil, MascotReactions                                    */
/* -------------------------------------------------------------------------- */

export function SketchLoader({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <circle
        cx="32"
        cy="32"
        r="27"
        fill="var(--tint-rose)"
        stroke="var(--ink)"
        strokeWidth="2.5"
        className="nb-sketch-a-stroke"
      />
      <path
        d="M21 45L32 18L43 45M25.5 36H38.5"
        stroke="var(--marker-red)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="nb-sketch-a-stroke"
      />
    </svg>
  );
}

export function LineBoil({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { isInView } = useInView(ref);
  const level = useMotionLevel();
  const active = level === 'full' && isInView;
  return (
    <div ref={ref} className={`${active ? 'nb-line-boil' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function MascotReactions({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { isInView } = useInView(ref);
  const level = useMotionLevel();
  if (level === 'off' || !isInView) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      ref={ref}
      whileHover={level === 'full' ? { rotate: -4, y: -3 } : undefined}
      animate={level === 'full' ? { y: [0, -2, 0] } : undefined}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
