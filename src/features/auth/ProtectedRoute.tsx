// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-GE2JFHHDHD
import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';
import { RoadmapMetricsProvider } from '@/contexts/RoadmapMetricsContext';
import { StreakProvider } from '@/contexts/StreakContext';
import { needsRoadmapMigration } from '@/lib/roadmapMigrationCheck';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { formatYmd } from '@/utils/dateYmd';
import { useAuth } from './useAuth';

const CommandPalette = lazyWithRetry(() =>
  import('@/components/layout/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const NotificationPanel = lazyWithRetry(() =>
  import('@/components/notifications/NotificationPanel').then((m) => ({
    default: m.NotificationPanel,
  }))
);
const BadgeSyncWatcher = lazyWithRetry(() =>
  import('@/components/gamification/BadgeSyncWatcher').then((m) => ({
    default: m.BadgeSyncWatcher,
  }))
);
const GamificationEffectsLayer = lazyWithRetry(() =>
  import('@/components/gamification/GamificationEffectsLayer').then((m) => ({
    default: m.GamificationEffectsLayer,
  }))
);
const DailyBriefing = lazyWithRetry(() =>
  import('@/features/briefing/DailyBriefing').then((m) => ({ default: m.DailyBriefing }))
);
const RoadmapMigrationModal = lazyWithRetry(() =>
  import('@/features/migration/RoadmapMigrationModal').then((m) => ({
    default: m.RoadmapMigrationModal,
  }))
);
const PracticeFinderModal = lazyWithRetry(() =>
  import('@/features/practice/PracticeFinderModal').then((m) => ({
    default: m.PracticeFinderModal,
  }))
);
const StreakNotificationWatcher = lazyWithRetry(() =>
  import('@/hooks/useStreakNotifications').then((m) => ({
    default: m.StreakNotificationWatcher,
  }))
);
const FocusModeModal = lazyWithRetry(() =>
  import('@/features/focus/FocusModeModal').then((m) => ({ default: m.FocusModeModal }))
);
const WeeklyWrapUpModal = lazyWithRetry(() =>
  import('@/features/stories/WeeklyWrapUpModal').then((m) => ({ default: m.WeeklyWrapUpModal }))
);
const TopicQuizModal = lazyWithRetry(() =>
  import('@/features/quiz/TopicQuizModal').then((m) => ({ default: m.TopicQuizModal }))
);
const A2zAddProblemModal = lazyWithRetry(() =>
  import('@/features/a2z/A2zAddProblemModal').then((m) => ({ default: m.A2zAddProblemModal }))
);

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const roadmapLoading = useRoadmapStore((s) => s.loading);
  const tasks = useRoadmapStore((s) => s.tasks);
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);
  const setCommandPaletteOpen = useRoadmapStore((s) => s.setCommandPaletteOpen);
  const setShortcutsModalOpen = useRoadmapStore((s) => s.setShortcutsModalOpen);

  const briefingOpen = useRoadmapStore((s) => s.briefingOpen);
  const practiceModalOpen = useRoadmapStore((s) => s.practiceModalOpen);
  const commandPaletteOpen = useRoadmapStore((s) => s.commandPaletteOpen);
  const shortcutsModalOpen = useRoadmapStore((s) => s.shortcutsModalOpen);
  const notificationPanelOpen = useRoadmapStore((s) => s.notificationPanelOpen);
  const focusModalOpen = useRoadmapStore((s) => s.focusModalOpen);
  const weeklyStoryOpen = useRoadmapStore((s) => s.weeklyStoryOpen);
  const quizModalOpen = useRoadmapStore((s) => s.quizModalOpen);
  const a2zAddModalOpen = useRoadmapStore((s) => s.a2zAddModalOpen);

  const autoCheckedForUid = useRef<string | null>(null);
  const migrationPending = Boolean(profile && needsRoadmapMigration(profile, tasks));

  // Lightweight global keyboard shortcuts (loads CommandPalette chunk only when invoked)
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsModalOpen(false);
        setCommandPaletteOpen(!useRoadmapStore.getState().commandPaletteOpen);
        return;
      }
      if (e.key === 'Escape' && useRoadmapStore.getState().commandPaletteOpen) {
        e.preventDefault();
        setCommandPaletteOpen(false);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          Boolean(target?.isContentEditable);
        if (!isEditable && !useRoadmapStore.getState().commandPaletteOpen) {
          e.preventDefault();
          setShortcutsModalOpen(!useRoadmapStore.getState().shortcutsModalOpen);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandPaletteOpen, setShortcutsModalOpen, user]);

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

    const todayKey = formatYmd(new Date());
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
    return <AppSplashScreen phase="auth" label="Restoring Mission Control session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <RoadmapMetricsProvider>
      <StreakProvider>
        {children ?? <Outlet />}
        <Suspense fallback={null}>
          <StreakNotificationWatcher />
          <BadgeSyncWatcher />
          <GamificationEffectsLayer />
          {briefingOpen && <DailyBriefing />}
          {migrationPending && <RoadmapMigrationModal />}
          {practiceModalOpen && <PracticeFinderModal />}
          {(commandPaletteOpen || shortcutsModalOpen) && <CommandPalette />}
          {notificationPanelOpen && <NotificationPanel />}
          {focusModalOpen && <FocusModeModal />}
          {weeklyStoryOpen && <WeeklyWrapUpModal />}
          {quizModalOpen && <TopicQuizModal />}
          {a2zAddModalOpen && <A2zAddProblemModal />}
        </Suspense>
      </StreakProvider>
    </RoadmapMetricsProvider>
  );
}
