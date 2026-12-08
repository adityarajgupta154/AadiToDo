import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { ToastContainer } from '@/components/ui';
import { EmailVerificationBanner } from '@/components/notifications/EmailVerificationBanner';
import { InstallPwaBanner } from '@/components/notifications/InstallPwaBanner';
import { StreakAlertBanners } from '@/components/notifications/StreakAlertBanners';
import {
  RoadmapMetricsProvider,
  useHasRoadmapMetricsProvider,
} from '@/contexts/RoadmapMetricsContext';
import { StreakProvider, useHasStreakProvider } from '@/contexts/StreakContext';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { BackToTopButton } from './BackToTopButton';
import { BottomTabBar } from './BottomTabBar';
import { FooterBanner } from './FooterBanner';
import { PosterBackground } from './HeaderDecorators';
import { TopNav } from './TopNav';

export interface AppShellProps {
  children: ReactNode;
  showFooterBanner?: boolean;
}

export function AppShell({ children, showFooterBanner = true }: AppShellProps) {
  const hasMetricsProvider = useHasRoadmapMetricsProvider();
  const hasStreakProvider = useHasStreakProvider();
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const setShortcutsModalOpen = useRoadmapStore((s) => s.setShortcutsModalOpen);

  const shellContent = (
    <div className="min-h-dvh-fallback relative flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-brand-red focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <PosterBackground />
      <TopNav />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-5 md:px-6 md:pb-10 md:pt-6 lg:px-8"
      >
        <motion.div
          key={pathname}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1"
        >
          <EmailVerificationBanner />
          <StreakAlertBanners />
          {children}
        </motion.div>
        {showFooterBanner && (
          <FooterBanner
            className="mt-auto pt-10"
            onShowShortcuts={() => setShortcutsModalOpen(true)}
          />
        )}
      </main>
      <InstallPwaBanner floatingBottom />
      <BackToTopButton />
      <BottomTabBar />
      <ToastContainer hasBottomBar />
    </div>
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
