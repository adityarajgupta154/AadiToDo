import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { NotificationPanel } from '@/components/notifications/NotificationPanel';
import { BadgeSyncWatcher } from '@/components/gamification/BadgeSyncWatcher';
import { GamificationEffectsLayer } from '@/components/gamification/GamificationEffectsLayer';
import { RoadmapMetricsProvider } from '@/contexts/RoadmapMetricsContext';
import { StreakProvider } from '@/contexts/StreakContext';
import { DailyBriefing } from '@/features/briefing/DailyBriefing';
import { RoadmapMigrationModal } from '@/features/migration/RoadmapMigrationModal';
import { PracticeFinderModal } from '@/features/practice/PracticeFinderModal';
import { StreakNotificationWatcher } from '@/hooks/useStreakNotifications';
import { needsRoadmapMigration } from '@/lib/roadmapMigration';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { formatDateKey } from '@/utils/progress';
import { useAuth } from './useAuth';

const FocusModeModal = lazyWithRetry(() =>
  import('@/features/focus/FocusModeModal').then((m) => ({ default: m.FocusModeModal }))
);
const WeeklyWrapUpModal = lazyWithRetry(() =>
  import('@/features/stories/WeeklyWrapUpModal').then((m) => ({ default: m.WeeklyWrapUpModal }))
);
const TopicQuizModal = lazyWithRetry(() =>
  import('@/features/quiz/TopicQuizModal').then((m) => ({ default: m.TopicQuizModal }))
);

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const roadmapLoading = useRoadmapStore((s) => s.loading);
  const tasks = useRoadmapStore((s) => s.tasks);
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const autoCheckedForUid = useRef<string | null>(null);
  const migrationPending = Boolean(profile && needsRoadmapMigration(profile, tasks));

  // Handle manifest app shortcut (/app?action=briefing)
  useEffect(() => {
    if (!user || roadmapLoading) return;
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'briefing') {
      setBriefingOpen(true);
      params.delete('action');
      const nextSearch = params.toString();
      navigate(
        { pathname: location.pathname, search: nextSearch ? `?${nextSearch}` : '' },
        { replace: true }
      );
    }
  }, [location.pathname, location.search, navigate, roadmapLoading, setBriefingOpen, user]);

  useEffect(() => {
    if (!user || !profile || roadmapLoading || migrationPending) return;
    if (autoCheckedForUid.current === user.uid) return;
    autoCheckedForUid.current = user.uid;

    const todayKey = formatDateKey(new Date());
    const shouldShow =
      profile.showDailyBriefing !== false && profile.lastBriefingDate !== todayKey;
    if (shouldShow) {
      setBriefingOpen(true);
    }
  }, [migrationPending, user, profile, roadmapLoading, setBriefingOpen]);

  useEffect(() => {
    if (!user) {
      autoCheckedForUid.current = null;
    }
  }, [user]);

  if (loading) {
    return <AppSplashScreen label="Restoring session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <RoadmapMetricsProvider>
      <StreakProvider>
        {children ?? <Outlet />}
        <DailyBriefing />
        <RoadmapMigrationModal />
        <PracticeFinderModal />
        <CommandPalette />
        <NotificationPanel />
        <StreakNotificationWatcher />
        <BadgeSyncWatcher />
        <GamificationEffectsLayer />
        <Suspense fallback={null}>
          <FocusModeModal />
          <WeeklyWrapUpModal />
          <TopicQuizModal />
        </Suspense>
      </StreakProvider>
    </RoadmapMetricsProvider>
  );
}
