import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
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
    <motion.div
      initial="hidden"
      animate="visible"
      variants={stagger.container(step)}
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
  const { level } = useMotion();

  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div variants={resolveVariantsForLevel('staggerItem', level)} className={className}>
      {children}
    </motion.div>
  );
}
