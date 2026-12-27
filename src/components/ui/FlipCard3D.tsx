// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TBPDCKCKHY
import type { ReactNode } from 'react';
import { m } from 'framer-motion';
import { SPRINGS } from '@/motion/tokens';
import { useMotion } from '@/motion/useMotion';

export interface FlipCard3DProps {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  className?: string;
}

/**
 * Accessible CSS 3D flip card (rotates along Y axis in 3D space in Full/Lite; instant swap in Off).
 */
export function FlipCard3D({
  front,
  back,
  flipped,
  className = '',
}: FlipCard3DProps) {
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  if (isOff) {
    return <div className={`min-w-0 max-w-full ${className}`}>{flipped ? back : front}</div>;
  }

  return (
    <div
      className={`relative min-w-0 max-w-full ${className}`}
      style={{ perspective: '1100px' }}
    >
      <m.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={level === 'lite' ? { duration: 0.22, ease: 'easeOut' } : SPRINGS.snappy}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative w-full"
      >
        <div
          aria-hidden={flipped || undefined}
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          className={`w-full ${flipped ? 'pointer-events-none invisible' : 'relative'}`}
        >
          {front}
        </div>

        <div
          aria-hidden={!flipped || undefined}
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
          className={`w-full ${
            flipped ? 'relative' : 'pointer-events-none invisible absolute inset-0'
          }`}
        >
          {back}
        </div>
      </m.div>
    </div>
  );
}
