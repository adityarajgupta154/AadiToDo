import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppSplashScreen } from '@/components/layout/AppSplashScreen';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { PwaUpdateToast } from '@/components/notifications/PwaUpdateToast';
import { AuthProvider } from '@/features/auth/AuthContext';
import { useAuth } from '@/features/auth/useAuth';
import { useAppMode, useAppModeClassSync } from '@/hooks/useAppMode';
import { useKeyboardViewportSetup } from '@/hooks/useKeyboardViewport';
import { MotionProvider, useMotion } from '@/motion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { setHapticsEnabled } from '@/utils/haptics';
import { applyAccentTheme } from '@/utils/themeEngine';

const LandingPage = lazy(() =>
  import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ProtectedRoute = lazy(() =>
  import('@/features/auth/ProtectedRoute').then((m) => ({ default: m.ProtectedRoute }))
);
const DashboardPage = lazy(() =>
  import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const NotFoundPage = lazy(() =>
  import('@/features/notfound/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const RoadmapPage = lazy(() =>
  import('@/features/roadmap/RoadmapPage').then((m) => ({ default: m.RoadmapPage }))
);
const MonthPage = lazy(() =>
  import('@/features/roadmap/MonthPage').then((m) => ({ default: m.MonthPage }))
);
const WeekPage = lazy(() =>
  import('@/features/week/WeekPage').then((m) => ({ default: m.WeekPage }))
);
const DsaPage = lazy(() =>
  import('@/features/dsa/DsaPage').then((m) => ({ default: m.DsaPage }))
);
const PracticePage = lazy(() =>
  import('@/features/practice/PracticePage').then((m) => ({ default: m.PracticePage }))
);
const ProjectsPage = lazy(() =>
  import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const LogPage = lazy(() =>
  import('@/features/log/LogPage').then((m) => ({ default: m.LogPage }))
);
const AnalyticsPage = lazy(() =>
  import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const ResourcesPage = lazy(() =>
  import('@/features/resources/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const SettingsPage = lazy(() =>
  import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const StyleGuidePage = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/styleguide/StyleGuidePage').then((m) => ({ default: m.StyleGuidePage }))
    )
  : null;
const DebugPage = import.meta.env.DEV
  ? lazy(() => import('@/features/debug/DebugPage').then((m) => ({ default: m.DebugPage })))
  : null;
const ResponsiveTestPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/dev/ResponsiveTestPage').then((m) => ({
        default: m.ResponsiveTestPage,
      }))
    )
  : null;
const MotionLabPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/dev/MotionLabPage').then((m) => ({
        default: m.MotionLabPage,
      }))
    )
  : null;
const DevFpsMeterOverlay = import.meta.env.DEV
  ? lazy(() =>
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
  const syncedUidRef = useRef<string | null>(null);

  useEffect(() => {
    applyAccentTheme(accentTheme);
  }, [accentTheme]);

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

function HomeGate({ appEntry = false }: { appEntry?: boolean }) {
  const { user, loading } = useAuth();
  const isAppMode = useAppMode();
  if (loading) return <AppSplashScreen />;
  if (user) {
    return (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    );
  }
  if (appEntry || isAppMode) {
    return <Navigate to="/login" replace />;
  }
  return <LandingPage />;
}

export function App() {
  useKeyboardViewportSetup();
  useAppModeClassSync();

  return (
    <ErrorBoundary>
      <MotionProvider>
        <BrowserRouter>
          <AuthProvider>
            <MotionProfileSync />
            <Suspense fallback={<AppSplashScreen label="Loading view..." />}>
              <Routes>
                <Route path="/" element={<HomeGate />} />
                <Route path="/app" element={<HomeGate appEntry />} />
                <Route path="/dashboard" element={<HomeGate appEntry />} />
                <Route path="/login" element={<LoginPage />} />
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

                <Route element={<ProtectedRoute />}>
                  <Route path="/roadmap" element={<RoadmapPage />} />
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
