import { AnimatePresence, motion } from 'framer-motion';
import { Mascot } from '@/components/ui/Mascot';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { SPRING_CONFIGS } from '@/utils/motion';

export function GamificationEffectsLayer() {
  const reduced = usePrefersReducedMotion();
  const { xpBursts, celebration, clearCelebration } = useGamificationFeedbackStore();

  return (
    <>
      {/* Floating "+25 XP" bursts flying upward toward the XP/header bar */}
      {!reduced && xpBursts.length > 0 && (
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
                className="rounded-full border-2 border-[#1F2430] bg-brand-gold px-3 py-1 font-display text-xs font-extrabold text-ink shadow-sticker-sm"
              >
                {burst.label} ⚡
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
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.95 }}
              transition={reduced ? { duration: 0.08 } : SPRING_CONFIGS.bouncy}
              onClick={clearCelebration}
              className="pointer-events-auto flex max-w-md cursor-pointer items-center gap-3 rounded-poster border-2 border-[#1F2430] bg-white px-4 py-3 shadow-sticker dark:border-amber-400/75 dark:bg-[#151a26]"
            >
              <Mascot mood="celebrating" size="sm" animate={!reduced} />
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
