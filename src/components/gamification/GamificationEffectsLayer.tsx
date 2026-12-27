// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-BIKNIZR5DB
import { useEffect, useRef } from 'react';
import { AnimatePresence, m as motion } from 'framer-motion';
import { Mascot } from '@/components/ui/Mascot';
import { useMotion } from '@/motion';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { triggerXpGainParticles } from '@/utils/confetti';
import { SPRING_CONFIGS } from '@/utils/motion';

const RADIAL_SPARKS = [
  { x: -24, y: -16, color: '#F5B301' },
  { x: 24, y: -16, color: '#D7263D' },
  { x: -28, y: 4, color: '#3B82F6' },
  { x: 28, y: 4, color: '#34A853' },
  { x: -14, y: -26, color: '#F5B301' },
  { x: 14, y: -26, color: '#D7263D' },
];

export function GamificationEffectsLayer() {
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';
  const isFull = level === 'full' && !reduced;
  const { xpBursts, celebration, clearCelebration } = useGamificationFeedbackStore();
  const lastBurstCountRef = useRef(xpBursts.length);

  useEffect(() => {
    if (xpBursts.length > lastBurstCountRef.current && isFull) {
      triggerXpGainParticles();
    }
    lastBurstCountRef.current = xpBursts.length;
  }, [isFull, xpBursts.length]);

  return (
    <>
      {/* Floating "+25 XP" bursts + radial sparkle particles */}
      {!isOff && xpBursts.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-6 top-20 z-50 flex flex-col items-end gap-1.5"
        >
          <AnimatePresence>
            {xpBursts.map((burst) => (
              <motion.div
                key={burst.id}
                initial={{ opacity: 0, y: 28, scale: 0.8 }}
                animate={{ opacity: [0, 1, 1, 0], y: -32, scale: [0.8, 1.08, 1] }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="relative rounded-full border-2 border-[#1F2430] bg-brand-gold px-3 py-1 font-display text-xs font-extrabold text-ink shadow-sticker-sm"
              >
                {burst.label} ⚡
                {isFull &&
                  RADIAL_SPARKS.map((sp, sIdx) => (
                    <motion.span
                      key={sIdx}
                      initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                      animate={{ opacity: 0, x: sp.x, y: sp.y, scale: 0.35 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                      style={{ backgroundColor: sp.color }}
                      className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    />
                  ))}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Bigger celebration banner with Mascot on Month Complete / New Badge Unlock */}
      <AnimatePresence>
        {celebration && (
          <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
            <motion.div
              role="status"
              initial={isOff ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={isOff ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.95 }}
              transition={isOff ? { duration: 0.08 } : SPRING_CONFIGS.bouncy}
              onClick={clearCelebration}
              className="pointer-events-auto flex max-w-md cursor-pointer items-center gap-3 rounded-poster border-2 border-[#1F2430] bg-white px-4 py-3 shadow-sticker dark:border-amber-400/75 dark:bg-[#151a26]"
            >
              <Mascot mood="celebrating" size="sm" animate={!isOff} />
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold text-ink">{celebration.title}</p>
                <p className="text-xs font-semibold text-ink-muted">{celebration.subtitle}</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
