// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-Y2KXSWF6BS
import { Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { RouteProgressBar } from '@/components/layout/RouteProgressBar';
import { PwaUpdateToast } from '@/components/notifications/PwaUpdateToast';
import { RouteSkeletonFallback } from '@/components/ui/Skeleton';
import { AuthProvider } from '@/features/auth/AuthContext';
import { useAuth } from '@/features/auth/useAuth';
import { useAppMode, useAppModeClassSync } from '@/hooks/useAppMode';
import { useKeyboardViewportSetup } from '@/hooks/useKeyboardViewport';
import { MotionProvider } from '@/motion/MotionProvider';
import { useMotion } from '@/motion/useMotion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { setHapticsEnabled } from '@/utils/haptics';
import { applyAccentTheme } from '@/utils/themeEngine';

const LandingPage = lazyWithRetry(() =>
  import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazyWithRetry(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const DevelopedPage = lazyWithRetry(() =>
  import('@/features/developed/DevelopedPage').then((m) => ({ default: m.DevelopedPage }))
);
const ProtectedRoute = lazyWithRetry(() =>
  import('@/features/auth/ProtectedRoute').then((m) => ({ default: m.ProtectedRoute }))
);
const PersistentAppShell = lazyWithRetry(() =>
  import('@/components/layout/AppShell').then((m) => ({ default: m.PersistentAppShell }))
);
const DashboardPage = lazyWithRetry(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const NotFoundPage = lazyWithRetry(() =>
  import('@/features/notfound/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const RoadmapPage = lazyWithRetry(() =>
  import('@/features/roadmap/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const A2zSheetPage = lazyWithRetry(() =>
  import('@/features/a2z/A2zSheetPage').then((m) => ({ default: m.A2zSheetPage }))
);
const MonthPage = lazyWithRetry(() =>
  import('@/features/roadmap/MonthPage').then((m) => ({ default: m.MonthPage }))
);
const WeekPage = lazyWithRetry(() =>
  import('@/features/week/WeekPage').then((m) => ({ default: m.WeekPage }))
);
const DsaPage = lazyWithRetry(() =>
  import('@/features/dsa/DsaPage').then((m) => ({ default: m.DsaPage }))
);
const PracticePage = lazyWithRetry(() =>
  import('@/features/practice/PracticePage').then((m) => ({ default: m.PracticePage }))
);
const ProjectsPage = lazyWithRetry(() =>
  import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const LogPage = lazyWithRetry(() =>
  import('@/features/log/LogPage').then((m) => ({ default: m.LogPage }))
);
const AnalyticsPage = lazyWithRetry(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const ResourcesPage = lazyWithRetry(() =>
  import('@/features/resources/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const SettingsPage = lazyWithRetry(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const StyleGuidePage = import.meta.env.DEV
  ? lazyWithRetry(() =>
      import('@/features/styleguide/StyleGuidePage').then((m) => ({ default: m.StyleGuidePage }))
    )
  : null;
const DebugPage = import.meta.env.DEV
  ? lazyWithRetry(() => import('@/features/debug/DebugPage').then((m) => ({ default: m.DebugPage })))
  : null;
const ResponsiveTestPage = import.meta.env.DEV
  ? lazyWithRetry(() =>
      import('@/features/dev/ResponsiveTestPage').then((m) => ({
        default: m.ResponsiveTestPage,
      }))
    )
  : null;
const MotionLabPage = import.meta.env.DEV
  ? lazyWithRetry(() =>
      import('@/features/dev/MotionLabPage').then((m) => ({
        default: m.MotionLabPage,
      }))
    )
  : null;
const DevFpsMeterOverlay = import.meta.env.DEV
  ? lazyWithRetry(() =>
      import('@/motion/FpsMeterOverlay').then((m) => ({
        default: m.FpsMeterOverlay,
      }))
    )
  : null;

function MotionProfileSync() {
  const { user, profile } = useAuth();
  const { setPreference } = useMotion();
  const accentTheme = useRoadmapStore((s) => s.preferences.accentTheme);
  const hapticsEnabled = useRoadmapStore((s) => s.preferences.hapticsEnabled);
  const handwrittenAccents = useRoadmapStore((s) => s.preferences.handwrittenAccents ?? true);
  const syncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    applyAccentTheme(accentTheme);
  }, [accentTheme]);

  useEffect(() => {
    document.documentElement.dataset.handwritten = handwrittenAccents ? 'true' : 'false';
  }, [handwrittenAccents]);

  useEffect(() => {
    setHapticsEnabled(hapticsEnabled);
  }, [hapticsEnabled]);

  useEffect(() => {
    if (!user) {
      syncedUidRef.current = null;
      return;
    }
    if (profile?.animationLevel && syncedUidRef.current !== `${user.uid}:${profile.animationLevel}`) {
      syncedUidRef.current = `${user.uid}:${profile.animationLevel}`;
      setPreference(profile.animationLevel);
    }
  }, [profile?.animationLevel, setPreference, user]);

  return null;
}

/**
 * Unified authenticated layout route so moving between Dashboard, Roadmap,
 * DSA Journal, Practice Library, Projects, Study Log, Analytics, Resources,
 * Settings, Month, Week, and A2Z keeps ONE persistent shell mounted while only
 * `<PageFlip>` turns inside `<main>`.
 */
function AuthenticatedShellGate() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const isAppMode = useAppMode();
  const [hadBootLoading] = useState(() => loading);
  const [minElapsed, setMinElapsed] = useState(!loading);

  useEffect(() => {
    if (!hadBootLoading) return;
    const minId = window.setTimeout(() => setMinElapsed(true), 300);
    return () => window.clearTimeout(minId);
  }, [hadBootLoading]);

  if (loading || (hadBootLoading && !minElapsed)) {
    return <AppSplashScreen phase={loading ? 'auth' : 'data'} progress={loading ? 0.6 : 1} />;
  }

  if (!user) {
    if (pathname === '/' && !isAppMode) {
      return <LandingPage />;
    }
    return <Navigate to="/login" replace />;
  }

  return (
    <ProtectedRoute>
      <PersistentAppShell>
        <Suspense fallback={<RouteSkeletonFallback />}>
          <Outlet />
        </Suspense>
      </PersistentAppShell>
    </ProtectedRoute>
  );
}

export function App() {
  useKeyboardViewportSetup();
  useAppModeClassSync();

  useEffect(() => {
    const splash = document.getElementById('app-boot-splash');
    if (!splash) return;
    splash.classList.add('is-done');
    const removeId = window.setTimeout(() => {
      splash.remove();
    }, 220);
    return () => window.clearTimeout(removeId);
  }, []);

  return (
    <ErrorBoundary>
      <MotionProvider>
        <BrowserRouter>
          <AuthProvider>
            <MotionProfileSync />
            <RouteProgressBar />
            <Suspense fallback={<RouteSkeletonFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/developed" element={<DevelopedPage />} />
                {import.meta.env.DEV && StyleGuidePage && (
                  <Route path="/styleguide" element={<StyleGuidePage />} />
                )}
                {import.meta.env.DEV && DebugPage && (
                  <Route path="/debug" element={<DebugPage />} />
                )}
                {import.meta.env.DEV && ResponsiveTestPage && (
                  <Route path="/responsive-test" element={<ResponsiveTestPage />} />
                )}
                {import.meta.env.DEV && MotionLabPage && (
                  <Route path="/motion-lab" element={<MotionLabPage />} />
                )}

                <Route element={<AuthenticatedShellGate />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/app" element={<DashboardPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/roadmap" element={<RoadmapPage />} />
                  <Route path="/roadmap/a2z" element={<A2zSheetPage />} />
                  <Route path="/month/:n" element={<MonthPage />} />
                  <Route path="/week/:n" element={<WeekPage />} />
                  <Route path="/dsa" element={<DsaPage />} />
                  <Route path="/practice" element={<PracticePage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/log" element={<LogPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/resources" element={<ResourcesPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            <PwaUpdateToast />
            {import.meta.env.DEV && DevFpsMeterOverlay && (
              <Suspense fallback={null}>
                <DevFpsMeterOverlay />
              </Suspense>
            )}
          </AuthProvider>
        </BrowserRouter>
      </MotionProvider>
    </ErrorBoundary>
  );
}

export default App;
