// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-IPJL4GUFL2
import { m as motion, useReducedMotion } from 'framer-motion';
import { Bell3D } from '@/components/ui/ThemeIllustrations';
import { useStreakActions, useStreakState } from '@/contexts/StreakContext';

export function NotificationBell({ className = '' }: { className?: string }) {
  const reduced = useReducedMotion();
  const { user, showRedDot, panelOpen, report } = useStreakState();
  const { togglePanel } = useStreakActions();

  if (!user) return null;

  const isUrgent = showRedDot;
  const label = isUrgent
    ? `Streak alert: ${report.status === 'broken' ? 'streak broken' : 'streak at risk'}`
    : 'Streak notifications and report';

  return (
    <button
      type="button"
      onClick={() => void togglePanel()}
      aria-label={label}
      aria-expanded={panelOpen}
      aria-haspopup="dialog"
      className={`relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 transition-colors hover:bg-month-1-tint hover:text-brand-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60 md:min-h-[36px] md:min-w-[36px] ${
        panelOpen ? 'bg-month-1-tint text-brand-red-deep' : 'text-ink-muted'
      } ${className}`}
    >
      <motion.span
        animate={
          isUrgent && !reduced
            ? { rotate: [0, -14, 14, -10, 10, 0] }
            : { rotate: 0 }
        }
        transition={
          isUrgent && !reduced
            ? { duration: 0.65, repeat: Infinity, repeatDelay: 4 }
            : undefined
        }
        className="inline-flex"
      >
        <Bell3D size={22} urgent={isUrgent} />
      </motion.span>

      {isUrgent && (
        <span
          aria-hidden="true"
          className="absolute right-2 top-2 flex h-2.5 w-2.5 md:right-1.5 md:top-1.5"
        >
          {!reduced && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-red opacity-75" />
          )}
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-red ring-2 ring-white" />
        </span>
      )}
    </button>
  );
}
