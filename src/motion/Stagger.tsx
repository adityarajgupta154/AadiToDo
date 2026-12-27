// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RURW7B34PZ
import type { ReactNode } from 'react';
import { m } from 'framer-motion';
import { useMotion } from './useMotion';
import { resolveVariantsForLevel, stagger } from './variants';

export interface StaggerProps {
  children: ReactNode;
  delayStep?: number;
  className?: string;
}

export function Stagger({
  children,
  delayStep = 0.045,
  className = '',
}: StaggerProps) {
  const { level } = useMotion();

  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }

  const step = level === 'lite' ? Math.min(0.02, delayStep * 0.45) : delayStep;

  return (
    <m.div
      initial="hidden"
      animate="visible"
      variants={stagger.container(step)}
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const { level } = useMotion();

  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div variants={resolveVariantsForLevel('staggerItem', level)} className={className}>
      {children}
    </m.div>
  );
}
