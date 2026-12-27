// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-M35PBMI35U
import { NavLink, useLocation } from 'react-router-dom';
import { m as motion } from 'framer-motion';
import { HandDrawnUnderline, StickyNote } from '@/components/notebook';
import { Mascot } from '@/components/ui/Mascot';
import { NOTEBOOK_DURATIONS, NOTEBOOK_EASINGS } from '@/motion/tokens';
import { useMotionLevel } from '@/motion/useMotion';
import { prefetchRoute } from '@/utils/prefetchRoutes';
import { EmblemA } from './EmblemA';
import { SIDEBAR_NAV_ITEMS } from './navItems';

export function PaperSidebar() {
  const { pathname } = useLocation();
  const motionLevel = useMotionLevel();
  const isOff = motionLevel === 'off';

  return (
    <aside
      aria-label="Primary"
      className="hidden w-[72px] shrink-0 flex-col border-r border-nb-line bg-nb-paper-2/65 px-2.5 py-4 lg:sticky lg:top-0 lg:flex lg:max-h-dvh lg:self-start xl:w-[232px] xl:px-3.5"
    >
      {/* Brand */}
      <NavLink
        to="/app"
        className="mb-5 flex items-center gap-2.5 rounded-[10px] px-1.5 py-1 hover:bg-nb-paper"
      >
        <EmblemA size={28} />
        <div className="hidden min-w-0 xl:block">
          <div className="font-heading text-sm font-bold leading-tight text-nb-ink">
            AI Roadmap
          </div>
          <div className="truncate font-mono text-[10px] text-nb-ink-2">
            My Engineering Journal
          </div>
        </div>
      </NavLink>

      {/* 9 Navigation Items */}
      <nav className="flex flex-1 flex-col gap-1">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              aria-current={active ? 'page' : undefined}
              onPointerEnter={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              onTouchStart={() => prefetchRoute(item.to)}
              className={`group relative flex min-h-[44px] items-center justify-center gap-3 overflow-hidden rounded-[10px] px-2.5 py-2 text-sm font-medium transition-colors xl:justify-start ${
                active
                  ? 'font-semibold text-nb-ink'
                  : 'text-nb-ink-2 hover:bg-nb-paper hover:text-nb-ink'
              }`}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  initial={isOff ? { scaleX: 1 } : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={
                    isOff
                      ? { duration: 0 }
                      : {
                          duration: NOTEBOOK_DURATIONS.highlighter,
                          ease: NOTEBOOK_EASINGS.highlighterSwipe,
                        }
                  }
                  style={{ originX: 0 }}
                  className="pointer-events-none absolute inset-0 rounded-[10px] bg-[var(--tint-rose)]"
                />
              )}
              <Icon
                className={`relative z-10 h-5 w-5 shrink-0 ${active ? 'text-nb-red' : 'text-nb-ink-2 group-hover:text-nb-ink'}`}
                aria-hidden="true"
              />
              <span className="relative z-10 hidden truncate xl:inline">{item.label}</span>
              {active && (
                <motion.span
                  aria-hidden="true"
                  initial={isOff ? { scaleX: 1 } : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={
                    isOff
                      ? { duration: 0 }
                      : {
                          duration: NOTEBOOK_DURATIONS.highlighter,
                          ease: NOTEBOOK_EASINGS.highlighterSwipe,
                        }
                  }
                  style={{ originX: 0 }}
                  className="pointer-events-none absolute bottom-1 left-3 right-3 z-10 hidden xl:block"
                >
                  <HandDrawnUnderline color="var(--marker-red)" />
                </motion.span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom sticky note + mascot (hidden on shorter viewports) */}
      <div className="mt-4 hidden flex-col gap-2 pt-3 [@media(min-height:800px)]:xl:flex">
        <StickyNote tint="sticky" tilt={-1} className="p-2.5">
          <p className="font-hand text-sm font-bold leading-snug text-nb-ink">
            &ldquo;Consistent effort today = dream career tomorrow.&rdquo;
          </p>
        </StickyNote>
        <div className="flex justify-end pr-1">
          <Mascot mood="happy" size="sm" />
        </div>
      </div>
    </aside>
  );
}
