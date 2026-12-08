import { useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useMotion } from './useMotion';
import { resolveVariantsForLevel } from './variants';

export interface RevealProps {
  children: ReactNode;
  preset?: 'fadeUp' | 'scaleIn' | 'pushIn';
  delay?: number;
  once?: boolean;
  className?: string;
}

/**
 * Shared scroll/mount reveal primitive driven by the active FUN LEVEL (`full` / `lite` / `off`).
 * Applies `will-change: transform, opacity` strictly during transition frames.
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

  if (level === 'off') {
    return <div className={className}>{children}</div>;
  }

  const variants = resolveVariantsForLevel(preset, level);

  return (
    <motion.div
      ref={nodeRef}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: 0.08 }}
      variants={variants}
      transition={level === 'lite' ? undefined : { delay }}
      onAnimationStart={() => {
        if (nodeRef.current) nodeRef.current.style.willChange = 'transform, opacity';
      }}
      onAnimationComplete={() => {
        if (nodeRef.current) nodeRef.current.style.willChange = 'auto';
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
