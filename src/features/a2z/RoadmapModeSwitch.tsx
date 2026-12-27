// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZC33FNPG3A
import { Link, useLocation } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { CalendarDays, Code2 } from 'lucide-react';
import { NOTEBOOK_DURATIONS, NOTEBOOK_EASINGS } from '@/motion/tokens';
import { useMotionLevel } from '@/motion/useMotion';

export function RoadmapModeSwitch() {
  const { pathname } = useLocation();
  const isA2z = pathname.startsWith('/roadmap/a2z');
  const motionLevel = useMotionLevel();
  const isOff = motionLevel === 'off';

  const tabs = [
    { to: '/roadmap', label: '24-Week Plan', active: !isA2z, testId: 'roadmap-tab-24w', Icon: CalendarDays },
    { to: '/roadmap/a2z', label: 'A2Z Sheet', active: isA2z, testId: 'roadmap-tab-a2z', Icon: Code2 },
  ] as const;

  return (
    <div className="mb-4">
      <div
        role="tablist"
        aria-label="Roadmap mode"
        className="inline-flex w-full items-center gap-1 rounded-[11px] border border-nb-border bg-nb-paper-2/80 p-1 sm:w-auto"
      >
        {tabs.map((tab) => {
          const TabIcon = tab.Icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              role="tab"
              aria-selected={tab.active}
              data-testid={tab.testId}
              className={`relative flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] px-2.5 py-1.5 text-xs font-semibold transition-colors sm:flex-initial sm:gap-2 sm:px-4 sm:text-sm ${
                tab.active ? 'text-nb-ink' : 'text-nb-ink-2 hover:text-nb-ink'
              }`}
            >
              {tab.active && (
                <motion.span
                  aria-hidden="true"
                  initial={isOff ? false : { opacity: 0.4, y: 2, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    isOff
                      ? { duration: 0 }
                      : { duration: NOTEBOOK_DURATIONS.tab, ease: NOTEBOOK_EASINGS.paperSettle }
                  }
                  className="pointer-events-none absolute inset-0 rounded-[9px] border border-nb-ink/75 bg-nb-paper notebook-shadow"
                />
              )}
              <TabIcon
                className={`relative z-10 h-4 w-4 shrink-0 ${tab.active ? 'text-nb-red' : ''}`}
                aria-hidden="true"
              />
              <span className="relative z-10">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
