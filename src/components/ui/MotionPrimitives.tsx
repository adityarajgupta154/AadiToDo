import { useEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { useIsMobile } from '@/hooks/useResponsive';

export function RevealSection({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  if (reduced || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
  stagger = 0.045,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  const reduced = useReducedMotion();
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
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  if (reduced || isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 0.65,
  className = '',
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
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
  children,
  className = '',
}: {
  active: boolean;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();

  if (reduced || isMobile || !active) {
    return <span className={`inline-flex ${className}`}>{children}</span>;
  }

  return (
    <motion.span
      animate={{ scale: [1, 1.15, 1], opacity: [0.9, 1, 0.9] }}
      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.span>
  );
}
