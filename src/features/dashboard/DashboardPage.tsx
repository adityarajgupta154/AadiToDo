import { useEffect, useState, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Layers, Sparkles, X } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { XpLevelBar } from '@/components/gamification/XpLevelBar';
import { SundayRevisionBanner } from '@/components/layout/SundayRevisionBanner';
import { Badge, Button, Card, SkeletonCard, type MonthNumber } from '@/components/ui';

const AchievementsSection = lazyWithRetry(() =>
  import('@/components/gamification/AchievementsSection').then((m) => ({
    default: m.AchievementsSection,
  }))
);
import { ROADMAP_VERSION } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  dismissWhatsNewForUid,
  readWhatsNewPendingForUid,
} from '@/lib/roadmapMigrationCheck';
import { useDailyPlan } from '@/hooks/useDailyPlan';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { MonthTower3D } from '@/three';
import { GoalStrip } from './components/GoalStrip';
import { HeroPoster } from './components/HeroPoster';
import { LiveOverviewAndTasks } from './components/LiveOverviewAndTasks';
import { MonthPosterSection } from './components/MonthPosterSection';
import { PosterBottomGrid } from './components/PosterBottomGrid';
import { lazyWithRetry } from '@/utils/lazyWithRetry';
import { scheduleIdlePrefetch } from '@/utils/prefetchRoutes';
import { SmartTodaySection } from '@/features/today/SmartTodaySection';

const A2zDashboardCard = lazyWithRetry(() =>
  import('@/features/a2z/A2zDashboardCard').then((m) => ({ default: m.A2zDashboardCard }))
);

function StickyTodayPlanBar() {
  const plan = useDailyPlan();
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);

  return (
    <div className="sticky top-[3.65rem] z-30 mb-3 md:hidden">
      <button
        type="button"
        onClick={() => setBriefingOpen(true)}
        className="toy-card flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-2xl border-[#1F2430]/25 bg-white/95 px-3.5 py-2 text-left transition-colors hover:bg-month-2-tint/60 dark:border-amber-500/40 dark:bg-[#141B30]/95"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-month-2 text-ink">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-extrabold text-ink">
              Today&apos;s Plan · {plan.shortDay}
            </span>
            <span className="block truncate text-[11px] font-medium text-ink-muted">
              {plan.focus}
            </span>
          </span>
        </span>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-month-1-tint px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-brand-red-deep">
          {plan.hoursLoggedToday.toFixed(1)}/{plan.targetHours}h
        </span>
      </button>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { currentWeekIndex, monthProgress, dsaSolvedCount, projectsByMonth } = useRoadmapMetrics();
  const whatsNewBannerVersion = useRoadmapStore((s) => s.whatsNewBannerVersion);
  const setWhatsNewBannerVersion = useRoadmapStore((s) => s.setWhatsNewBannerVersion);
  const [towerOpen, setTowerOpen] = useState(true);
  const [whatsNewDismissed, setWhatsNewDismissed] = useState(false);
  const currentMonth = Math.min(6, Math.max(1, Math.ceil(currentWeekIndex / 4))) as MonthNumber;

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
      {showWhatsNewCard && (
        <Card
          accent="gold"
          radius="md"
          padding="sm"
          className="mt-4 border-amber-400/70 bg-gradient-to-r from-[#FFF7DB] via-white to-[#FFF1C7] dark:from-[#1B223C] dark:via-[#141B30] dark:to-[#1B243E]"
          data-testid="whats-new-v2-banner"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="yellow">What&apos;s New · v{ROADMAP_VERSION}</Badge>
                <span className="font-display text-sm font-extrabold text-ink sm:text-base">
                  JavaScript Added from Week 1!
                </span>
              </div>
              <p className="text-xs text-ink-muted">
                28 bite-sized JavaScript sessions now run alongside Java &amp; DSA in Weeks 1–8
                (ES6, DOM, async/fetch mini-project, and React prep). Filter by track on any Week or
                in Daily Briefing — all your previous progress is intact.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link to="/week/1" onClick={handleDismissWhatsNew}>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Open Week 1 JS
                  </Button>
                </Link>
                <Button type="button" size="sm" variant="ghost" onClick={handleDismissWhatsNew}>
                  Got it
                </Button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismissWhatsNew}
              aria-label="Dismiss What's New"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 text-ink-muted hover:bg-black/5 dark:border-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </Card>
      )}
      <XpLevelBar className="mt-4" />
      <SmartTodaySection />
      <Suspense fallback={null}>
        <A2zDashboardCard />
      </Suspense>
      <GoalStrip />

      {/* Collapsible 3D Month Tower Journey */}
      <Card accent="red" radius="md" padding="sm" className="mt-5">
        <button
          type="button"
          onClick={() => setTowerOpen((v) => !v)}
          aria-expanded={towerOpen}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
        >
          <span className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand-red" aria-hidden="true" />
            <span className="font-display text-sm font-extrabold text-ink sm:text-base">
              3D Month Journey Tower
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
              towerOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {towerOpen && (
          <div className="mt-2">
            <MonthTower3D monthProgress={monthProgress} currentMonth={currentMonth} height={210} />
          </div>
        )}
      </Card>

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
