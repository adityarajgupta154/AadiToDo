import { Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout';
import { AchievementsSection } from '@/components/gamification/AchievementsSection';
import { XpLevelBar } from '@/components/gamification/XpLevelBar';
import { SundayRevisionBanner } from '@/components/layout/SundayRevisionBanner';
import { useDailyPlan } from '@/hooks/useDailyPlan';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { GoalStrip } from './components/GoalStrip';
import { HeroPoster } from './components/HeroPoster';
import { LiveOverviewAndTasks } from './components/LiveOverviewAndTasks';
import { MonthPosterSection } from './components/MonthPosterSection';
import { PosterBottomGrid } from './components/PosterBottomGrid';

function StickyTodayPlanBar() {
  const plan = useDailyPlan();
  const setBriefingOpen = useRoadmapStore((s) => s.setBriefingOpen);

  return (
    <div className="sticky top-[3.65rem] z-30 mb-3 md:hidden">
      <button
        type="button"
        onClick={() => setBriefingOpen(true)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-2xl border border-[#F8DC88] bg-white/95 px-3.5 py-2 text-left shadow-sm backdrop-blur-md transition-colors hover:bg-month-2-tint/60 dark:border-amber-500/30 dark:bg-[#151a26]/95"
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
  const { monthProgress, dsaSolvedCount, projectsByMonth } = useRoadmapMetrics();

  return (
    <AppShell>
      <StickyTodayPlanBar />
      <HeroPoster />
      <XpLevelBar className="mt-4" />
      <GoalStrip />
      <MonthPosterSection
        monthProgress={monthProgress}
        dsaSolvedCount={dsaSolvedCount}
        projectsByMonth={projectsByMonth}
      />
      <SundayRevisionBanner />
      <LiveOverviewAndTasks />
      <AchievementsSection />
      <PosterBottomGrid />
    </AppShell>
  );
}
