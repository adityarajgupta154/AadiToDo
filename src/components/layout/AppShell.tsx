// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-K3D7MOPV6G
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { NotebookPage } from '@/components/notebook';
import { ToastContainer, useToast } from '@/components/ui';
import { playSfx } from '@/lib/soundPack';
import { triggerHaptic } from '@/utils/haptics';
import { EmailVerificationBanner } from '@/components/notifications/EmailVerificationBanner';
import { InstallPwaBanner } from '@/components/notifications/InstallPwaBanner';
import { StreakAlertBanners } from '@/components/notifications/StreakAlertBanners';
import {
  RoadmapMetricsProvider,
  useHasRoadmapMetricsProvider,
} from '@/contexts/RoadmapMetricsContext';
import { StreakProvider, useHasStreakProvider } from '@/contexts/StreakContext';
import { PageFlip } from '@/motion/PageFlip';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { BottomTabBar } from './BottomTabBar';
import { FloatingActions } from './FloatingActions';
import { FooterBanner } from './FooterBanner';
import { PaperSidebar } from './PaperSidebar';
import { TopNav } from './TopNav';

const ManagedShellContext = createContext(false);

export interface AppShellProps {
  children: ReactNode;
  showFooterBanner?: boolean;
}

/**
 * Persistent outer Notebook shell (Task N1b).
 * Keeps SpiralBinding, PaperSidebar, TopNav, BottomTabBar, FloatingActions,
 * InstallPwaBanner, and ToastContainer mounted across route changes so only
 * `<PageFlip>` turns inside `<main>`.
 */
export function PersistentAppShell({ children }: { children: ReactNode }) {
  const hasMetricsProvider = useHasRoadmapMetricsProvider();
  const hasStreakProvider = useHasStreakProvider();
  const toast = useToast();

  const pullStartYRef = useRef<number | null>(null);
  const [pullOffset, setPullOffset] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const shellContent = (
    <ManagedShellContext.Provider value={true}>
      <div
        className="notebook-desk-bg min-h-dvh-fallback relative flex flex-col overflow-x-clip lg:p-4 xl:p-6"
        onTouchStart={(e) => {
          if (window.scrollY <= 2 && !document.querySelector('[role="dialog"]')) {
            pullStartYRef.current = e.touches[0]?.clientY ?? null;
          } else {
            pullStartYRef.current = null;
          }
        }}
        onTouchMove={(e) => {
          if (pullStartYRef.current === null || refreshing) return;
          if (window.scrollY > 2) {
            pullStartYRef.current = null;
            setPullOffset(0);
            return;
          }
          const dy = (e.touches[0]?.clientY ?? 0) - pullStartYRef.current;
          if (dy > 8) {
            setPullOffset(Math.min(72, dy * 0.5));
          }
        }}
        onTouchEnd={() => {
          if (pullStartYRef.current !== null && pullOffset >= 52 && !refreshing) {
            setRefreshing(true);
            playSfx('pour');
            triggerHaptic('tap');
            window.setTimeout(() => {
              setRefreshing(false);
              setPullOffset(0);
              toast.info('Synced & up to date!');
            }, 550);
          } else {
            setPullOffset(0);
          }
          pullStartYRef.current = null;
        }}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[10px] focus:bg-nb-red focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Skip to main content
        </a>

        {(pullOffset > 12 || refreshing) && (
          <div
            aria-live="polite"
            className="pointer-events-none flex justify-center py-2 text-xs font-semibold text-nb-red"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-ink/60 bg-nb-paper px-3 py-1 notebook-shadow">
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Syncing roadmap...' : pullOffset >= 52 ? 'Release to refresh' : 'Pull to refresh'}
            </span>
          </div>
        )}

        <div className="mx-auto flex w-full max-w-[1440px] flex-1">
          <NotebookPage className="flex-1 rounded-none border-0 lg:rounded-[14px] lg:border">
            <div className="flex min-h-full">
              <PaperSidebar />
              <div className="flex min-w-0 flex-1 flex-col">
                <TopNav />
                <main
                  id="main-content"
                  className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 md:px-6 lg:pb-10 lg:pt-6 xl:px-8"
                >
                  <PageFlip>
                    <EmailVerificationBanner />
                    <StreakAlertBanners />
                    {children}
                  </PageFlip>
                </main>
              </div>
            </div>
          </NotebookPage>
        </div>

        <InstallPwaBanner floatingBottom />
        <FloatingActions />
        <BottomTabBar />
        <ToastContainer hasBottomBar />
      </div>
    </ManagedShellContext.Provider>
  );

  if (hasMetricsProvider && hasStreakProvider) {
    return shellContent;
  }
  if (hasMetricsProvider && !hasStreakProvider) {
    return <StreakProvider>{shellContent}</StreakProvider>;
  }
  return (
    <RoadmapMetricsProvider>
      <StreakProvider>{shellContent}</StreakProvider>
    </RoadmapMetricsProvider>
  );
}

/**
 * Page-level shell wrapper.
 * When rendered inside `PersistentAppShell` (all authenticated app routes),
 * it becomes a lightweight pass-through so the sidebar, header, spiral binding,
 * bottom nav, FABs, and toasts NEVER unmount during page flips.
 */
export function AppShell({ children, showFooterBanner = true }: AppShellProps) {
  const isManaged = useContext(ManagedShellContext);
  const setShortcutsModalOpen = useRoadmapStore((s) => s.setShortcutsModalOpen);

  if (isManaged) {
    return (
      <>
        {children}
        {showFooterBanner && (
          <FooterBanner
            className="mt-auto pt-10"
            onShowShortcuts={() => setShortcutsModalOpen(true)}
          />
        )}
      </>
    );
  }

  return (
    <PersistentAppShell>
      {children}
      {showFooterBanner && (
        <FooterBanner
          className="mt-auto pt-10"
          onShowShortcuts={() => setShortcutsModalOpen(true)}
        />
      )}
    </PersistentAppShell>
  );
}
