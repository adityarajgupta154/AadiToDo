// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DNJW7GJWHI
import { useEffect, useRef, type ReactNode } from 'react';
import { m } from 'framer-motion';
import { useIsMobile } from '@/hooks/useResponsive';
import { useInView } from '@/motion/hooks';
import { Reveal as MotionReveal } from '@/motion/Reveal';
import { Stagger as MotionStagger, StaggerItem as MotionStaggerItem } from '@/motion/Stagger';
import { DURATIONS } from '@/motion/tokens';
import { useMotion } from '@/motion/useMotion';

export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <MotionReveal delay={delay} className={className}>
      {children}
    </MotionReveal>
  );
}

export const RevealSection = Reveal;

export function StaggerGrid({
  children,
  className = '',
  stagger = 0.045,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  const isMobile = useIsMobile();
  const { isOff } = useMotion();

  if (isOff || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <MotionStagger delayStep={stagger} className={className}>
      {children}
    </MotionStagger>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const isMobile = useIsMobile();
  const { isOff } = useMotion();

  if (isOff || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return <MotionStaggerItem className={className}>{children}</MotionStaggerItem>;
}

export function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = DURATIONS.countUp,
  className = '',
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const { level, isLite, isTabHidden } = useMotion();
  const reduced = level === 'off';
  const ref = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(reduced ? value : 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const format = (num: number) =>
      `${prefix}${decimals > 0 ? num.toFixed(decimals) : Math.round(num)}${suffix}`;

    if (reduced || isTabHidden) {
      el.textContent = format(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const durationMs = Math.max(120, Math.round((isLite ? Math.min(0.28, duration * 0.5) : duration) * 1000));
    const startMs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startMs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const latest = from + (value - from) * eased;
      el.textContent = format(latest);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value, decimals, prefix, suffix, duration, reduced, isLite, isTabHidden]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {decimals > 0 ? value.toFixed(decimals) : Math.round(value)}
      {suffix}
    </span>
  );
}

export function PulseFlame({
  active,
  streakLength = 1,
  children,
  className = '',
}: {
  active: boolean;
  streakLength?: number;
  children: ReactNode;
  className?: string;
}) {
  const { level, isTabHidden } = useMotion();
  const isMobile = useIsMobile();
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const { isInView } = useInView(wrapRef);
  const baseScale = active ? Math.min(1.26, 1 + Math.max(0, streakLength - 1) * 0.03) : 1;

  if (level === 'off' || !active || isTabHidden || !isInView) {
    return (
      <span
        ref={wrapRef}
        style={{ transform: `scale(${baseScale})` }}
        className={`inline-flex ${className}`}
      >
        {children}
      </span>
    );
  }

  const pulsePeak = isMobile || level === 'lite' ? baseScale * 1.07 : baseScale * 1.15;

  return (
    <m.span
      ref={wrapRef}
      animate={{
        scale: [baseScale, pulsePeak, baseScale * 0.96, baseScale],
        opacity: [0.88, 1, 0.92, 0.88],
      }}
      transition={{ duration: level === 'lite' ? 2.2 : 1.7, repeat: Infinity, ease: 'easeInOut' }}
      className={`inline-flex ${className}`}
    >
      {children}
    </m.span>
  );
}
