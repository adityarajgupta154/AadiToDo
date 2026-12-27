// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-X2SCGPS2LR
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useInView } from './hooks';
import { useMotion } from './useMotion';

export interface RevealProps {
  children: ReactNode;
  preset?: 'fadeUp' | 'scaleIn' | 'pushIn';
  delay?: number;
  once?: boolean;
  className?: string;
}

const INITIAL_TRANSFORM: Record<'fadeUp' | 'scaleIn' | 'pushIn', string> = {
  fadeUp: 'translate3d(0, 14px, 0)',
  scaleIn: 'scale(0.95)',
  pushIn: 'translate3d(0, 18px, 0) scale(0.96)',
};

/**
 * Lightweight intersection-driven reveal primitive (`full` / `lite` / `off`).
 * Uses pooled IntersectionObserver + GPU CSS transitions instead of Framer `whileInView`
 * so scroll performance never runs per-frame JS `measureScroll` layout reads.
 */
export function Reveal({
  children,
  preset = 'fadeUp',
  delay = 0,
  once = true,
  className = '',
}: RevealProps) {
  const { level } = useMotion();
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const { isInView } = useInView(nodeRef, { threshold: 0.06, once });
  const [settled, setSettled] = useState(false);

  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }

  const isLite = level === 'lite';
  const durationMs = isLite ? 180 : 320;
  const delayMs = isLite ? 0 : Math.round(delay * 1000);
  const easing = preset === 'scaleIn' && !isLite ? 'cubic-bezier(0.34, 1.4, 0.64, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)';

  const style: CSSProperties = {
    opacity: isInView ? 1 : 0,
    transform: isInView
      ? 'translate3d(0, 0, 0) scale(1)'
      : isLite
        ? 'translate3d(0, 8px, 0)'
        : INITIAL_TRANSFORM[preset],
    transitionProperty: 'opacity, transform',
    transitionDuration: `${durationMs}ms`,
    transitionTimingFunction: easing,
    transitionDelay: delayMs > 0 ? `${delayMs}ms` : '0ms',
    willChange: settled ? 'auto' : 'transform, opacity',
  };

  return (
    <div
      ref={nodeRef}
      style={style}
      onTransitionEnd={(e) => {
        if (e.target === nodeRef.current && isInView) {
          setSettled(true);
        }
      }}
      className={className}
    >
      {children}
    </div>
  );
}
