import { useEffect, useRef, type ReactNode } from 'react';
import { animate, motion } from 'framer-motion';
import { useIsMobile, usePrefersReducedMotion } from '@/hooks/useResponsive';
import { ANIMATION_DURATIONS, ANIMATION_EASINGS, MOTION_VARIANTS } from '@/utils/motion';

export function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: isMobile ? 6 : 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: isMobile ? ANIMATION_DURATIONS.fast : ANIMATION_DURATIONS.slow,
        delay: isMobile ? 0 : delay,
        ease: ANIMATION_EASINGS.easeOut,
      }}
      className={className}
    >
      {children}
    </motion.div>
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
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();

  if (reduced || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: stagger },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();

  if (reduced || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={MOTION_VARIANTS.staggerItem} className={className}>
      {children}
    </motion.div>
  );
}

export function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = ANIMATION_DURATIONS.countUp,
  className = '',
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const prevRef = useRef(reduced ? value : 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const format = (num: number) =>
      `${prefix}${decimals > 0 ? num.toFixed(decimals) : Math.round(num)}${suffix}`;

    if (reduced) {
      el.textContent = format(value);
      prevRef.current = value;
      return;
    }

    const from = prevRef.current;
    const controls = animate(from, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => {
        el.textContent = format(latest);
      },
      onComplete: () => {
        prevRef.current = value;
      },
    });

    return () => controls.stop();
  }, [value, decimals, prefix, suffix, duration, reduced]);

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
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const baseScale = active ? Math.min(1.26, 1 + Math.max(0, streakLength - 1) * 0.03) : 1;

  if (reduced || !active) {
    return (
      <span
        style={{ transform: `scale(${baseScale})` }}
        className={`inline-flex ${className}`}
      >
        {children}
      </span>
    );
  }

  const pulsePeak = isMobile ? baseScale * 1.08 : baseScale * 1.15;

  return (
    <motion.span
      animate={{
        scale: [baseScale, pulsePeak, baseScale * 0.96, baseScale],
        opacity: [0.88, 1, 0.92, 0.88],
      }}
      transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.span>
  );
}
