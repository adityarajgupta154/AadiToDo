// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VX3764FQEZ
import { m as motion } from 'framer-motion';
import { NOTEBOOK_DURATIONS, NOTEBOOK_EASINGS } from '@/motion/tokens';
import { useMotionLevel } from '@/motion/useMotion';
import { prefetchRoute } from '@/utils/prefetchRoutes';
import { useState, useSyncExternalStore } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  BrainCircuit,
  Calendar,
  Code2,
  Download,
  FolderKanban,
  Home,
  Layers,
  LogOut,
  Map as MapIcon,
  MoreHorizontal,
  Settings,
  Sparkles,
} from 'lucide-react';
import { NotebookSheet } from '@/components/notebook';
import { useAuth } from '@/features/auth/useAuth';
import {
  consumeDeferredInstallPrompt,
  getPwaInstallSnapshot,
  subscribePwaInstallStore,
} from '@/lib/pwaInstallStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';

const PRIMARY_TABS = [
  { to: '/app', label: 'Home', icon: Home, match: (p: string) => p === '/' || p === '/app' || p === '/dashboard' },
  {
    to: '/roadmap',
    label: 'Roadmap',
    icon: MapIcon,
    match: (p: string) => p.startsWith('/roadmap') || p.startsWith('/month/') || p.startsWith('/week/'),
  },
  { to: '/dsa', label: 'DSA', icon: Code2, match: (p: string) => p.startsWith('/dsa') },
  { to: '/practice', label: 'Practice', icon: Layers, match: (p: string) => p.startsWith('/practice') },
] as const;

const MORE_ITEMS = [
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/log', label: 'Study Log', icon: Calendar },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/resources', label: 'Resources', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export function BottomTabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const installSnap = useSyncExternalStore(
    subscribePwaInstallStore,
    getPwaInstallSnapshot,
    getPwaInstallSnapshot
  );
  const canInstallPrompt = Boolean(installSnap.deferredPrompt && !installSnap.sessionInstalled);
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);
  const setNotificationPanelOpen = useRoadmapStore((s) => s.setNotificationPanelOpen);
  const [moreOpen, setMoreOpen] = useState(false);
  const motionLevel = useMotionLevel();
  const isOff = motionLevel === 'off';

  const moreActive = MORE_ITEMS.some((i) => pathname.startsWith(i.to));

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-nb-ink/20 bg-nb-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(pathname);
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                onPointerEnter={() => prefetchRoute(tab.to)}
                onFocus={() => prefetchRoute(tab.to)}
                onTouchStart={() => prefetchRoute(tab.to)}
                className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold"
              >
                <span className="relative flex h-7 w-12 items-center justify-center overflow-hidden rounded-full">
                  {active && (
                    <motion.span
                      aria-hidden="true"
                      initial={isOff ? false : { scaleX: 0.4, opacity: 0.3 }}
                      animate={{ scaleX: 1, opacity: 1 }}
                      transition={
                        isOff
                          ? { duration: 0 }
                          : {
                              duration: NOTEBOOK_DURATIONS.highlighter,
                              ease: NOTEBOOK_EASINGS.highlighterSwipe,
                            }
                      }
                      className="pointer-events-none absolute inset-0 rounded-full bg-[var(--tint-rose)]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-4 w-4 ${active ? 'text-nb-red' : 'text-nb-ink-2'}`}
                    aria-hidden="true"
                  />
                </span>
                <span className={active ? 'text-nb-ink' : 'text-nb-ink-2'}>{tab.label}</span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold"
          >
            <span className="relative flex h-7 w-12 items-center justify-center overflow-hidden rounded-full">
              {moreActive && (
                <motion.span
                  aria-hidden="true"
                  initial={isOff ? false : { scaleX: 0.4, opacity: 0.3 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={
                    isOff
                      ? { duration: 0 }
                      : {
                          duration: NOTEBOOK_DURATIONS.highlighter,
                          ease: NOTEBOOK_EASINGS.highlighterSwipe,
                        }
                  }
                  className="pointer-events-none absolute inset-0 rounded-full bg-[var(--tint-rose)]"
                />
              )}
              <MoreHorizontal
                className={`relative z-10 h-4 w-4 ${moreActive ? 'text-nb-red' : 'text-nb-ink-2'}`}
                aria-hidden="true"
              />
            </span>
            <span className={moreActive ? 'text-nb-ink' : 'text-nb-ink-2'}>More</span>
          </button>
        </div>
      </nav>

      <NotebookSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More Menu">
        <div className="grid grid-cols-1 gap-1.5">
          {MORE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  navigate(item.to);
                }}
                className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-border bg-nb-paper-2/60 px-3.5 text-sm font-semibold text-nb-ink hover:bg-nb-paper-2"
              >
                <Icon className="h-4 w-4 text-nb-ink-2" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="my-1 border-t border-nb-line" />

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setBriefingOpen(true);
            }}
            className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-border bg-[var(--tint-sticky)] px-3.5 text-sm font-semibold text-nb-ink"
          >
            <Sparkles className="h-4 w-4 text-nb-red" />
            <span>Today&apos;s Plan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              openTopicQuiz();
            }}
            className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-border bg-nb-paper px-3.5 text-sm font-semibold text-nb-ink"
          >
            <BrainCircuit className="h-4 w-4 text-nb-red" />
            <span>Topic Quiz</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setNotificationPanelOpen(true);
            }}
            className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-border bg-nb-paper px-3.5 text-sm font-semibold text-nb-ink"
          >
            <Bell className="h-4 w-4 text-nb-ink-2" />
            <span>Notifications</span>
          </button>

          {canInstallPrompt && (
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                void consumeDeferredInstallPrompt();
              }}
              className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-border bg-nb-paper px-3.5 text-sm font-semibold text-nb-ink"
            >
              <Download className="h-4 w-4 text-nb-ink-2" />
              <span>Install App</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              void logout();
            }}
            className="flex min-h-[46px] items-center gap-3 rounded-[10px] border border-nb-rose bg-[var(--tint-rose)] px-3.5 text-sm font-semibold text-nb-red"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </NotebookSheet>
    </>
  );
}
