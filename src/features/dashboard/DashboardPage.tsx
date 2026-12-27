// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-H2QCHFR73R
import { useEffect, useState, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { XpLevelBar } from '@/components/gamification/XpLevelBar';
import { SundayRevisionBanner } from '@/components/layout/SundayRevisionBanner';
import { MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
import { SkeletonCard } from '@/components/ui';
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  dismissWhatsNewForUid,
  readWhatsNewPendingForUid,
} from '@/lib/roadmapMigrationCheck';
import { useDailyPlan } from '@/hooks/useDailyPlan';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { scheduleIdlePrefetch } from '@/utils/prefetchRoutes';
import { SmartTodaySection } from '@/features/today/SmartTodaySection';
import { DashboardNotebookWidgets } from './components/DashboardNotebookWidgets';
import { GoalStrip } from './components/GoalStrip';
import { HeroPoster } from './components/HeroPoster';
import { LiveOverviewAndTasks } from './components/LiveOverviewAndTasks';
import { MonthPosterSection } from './components/MonthPosterSection';
import { PosterBottomGrid } from './components/PosterBottomGrid';

const AchievementsSection = lazyWithRetry(() =>
  import('@/components/gamification/AchievementsSection').then((m) => ({
    default: m.AchievementsSection,
  }))
);

const A2zDashboardCard = lazyWithRetry(() =>
  import('@/features/a2z/A2zDashboardCard').then((m) => ({ default: m.A2zDashboardCard }))
);

function StickyTodayPlanBar() {
  const plan = useDailyPlan();
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);

  return (
    <div className="mb-3 lg:hidden">
      <button
        type="button"
        onClick={() => setBriefingOpen(true)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-[11px] border border-nb-border bg-nb-paper px-3.5 py-2 text-left transition-colors hover:bg-nb-paper-2"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-nb-yellow bg-[var(--tint-yellow)] text-nb-ink">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-nb-ink">
              Today&apos;s Plan · {plan.shortDay}
            </span>
            <span className="block truncate text-[11px] text-nb-ink-2">{plan.focus}</span>
          </span>
        </span>

        <StickerBadge tone="red" className="shrink-0 tabular-nums">
          {plan.hoursLoggedToday.toFixed(1)}/{plan.targetHours}h
        </StickerBadge>
      </button>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { monthProgress, dsaSolvedCount, projectsByMonth } = useRoadmapMetrics();
  const whatsNewBannerVersion = useRoadmapStore((s) => s.whatsNewBannerVersion);
  const setWhatsNewBannerVersion = useRoadmapStore((s) => s.setWhatsNewBannerVersion);
  const [whatsNewDismissed, setWhatsNewDismissed] = useState(false);

  useEffect(() => scheduleIdlePrefetch(['/roadmap', '/dsa']), []);

  const showWhatsNewCard =
    Boolean(user) &&
    !whatsNewDismissed &&
    (whatsNewBannerVersion === ROADMAP_VERSION ||
      (user ? readWhatsNewPendingForUid(user.uid, ROADMAP_VERSION) : false));

  const handleDismissWhatsNew = () => {
    setWhatsNewDismissed(true);
    setWhatsNewBannerVersion(null);
    if (user) {
      dismissWhatsNewForUid(user.uid, ROADMAP_VERSION);
    }
  };

  return (
    <AppShell>
      <StickyTodayPlanBar />
      <HeroPoster />
      <SmartTodaySection />

      {showWhatsNewCard && (
        <PaperCard tint="yellow" padding="sm" className="mt-4" data-testid="whats-new-v2-banner">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StickerBadge tone="sky">What&apos;s New · v{ROADMAP_VERSION}</StickerBadge>
                <span className="font-heading text-sm font-bold text-nb-ink sm:text-base">
                  Playlist updated: starts from Lecture 12
                </span>
              </div>
              <p className="text-xs text-nb-ink-2">
                All old W2–W24 Java &amp; DSA tasks and Lectures 0–11 are replaced by the CodeHelp
                playlist starting at Lecture 12 in Week 2 (129 lectures). Week 1, Python, React, ML,
                AI, streak, XP, and badges stay 100% protected.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link to="/week/2" onClick={handleDismissWhatsNew}>
                  <MarkerButton variant="primary" size="sm">
                    <span>Open Week 2</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </MarkerButton>
                </Link>
                <MarkerButton variant="ghost" size="sm" onClick={handleDismissWhatsNew}>
                  Got it
                </MarkerButton>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissWhatsNew}
              aria-label="Dismiss What's New"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] text-nb-ink-2 hover:bg-nb-paper-2"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </PaperCard>
      )}

      <XpLevelBar className="mt-4" />

      <Suspense fallback={null}>
        <A2zDashboardCard />
      </Suspense>

      <DashboardNotebookWidgets />
      <GoalStrip />

      <MonthPosterSection
        monthProgress={monthProgress}
        dsaSolvedCount={dsaSolvedCount}
        projectsByMonth={projectsByMonth}
      />
      <SundayRevisionBanner />
      <LiveOverviewAndTasks />
      <Suspense fallback={<SkeletonCard className="mt-6" />}>
        <AchievementsSection />
      </Suspense>
      <PosterBottomGrid />
    </AppShell>
  );
}
