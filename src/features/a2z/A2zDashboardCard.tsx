import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Flame, Sparkles } from 'lucide-react';
import { Badge, Button, Card, ProgressRing } from '@/components/ui';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import { computeOverallA2zProgress } from '@/data/a2z/progress';
import {
  buildA2zHash,
  computeSolvedTodayCount,
  findNextUpItem,
} from '@/data/a2z/selectors';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useA2zSync } from './useA2zStore';

export function A2zDashboardCard() {
  // Defer overview sync slightly after initial Dashboard mount to prioritize above-the-fold paint
  const { progressBySection, settings, loading } = useA2zSync(120);
  const { streaks } = useRoadmapMetrics();

  const overall = useMemo(
    () => computeOverallA2zProgress(A2Z_SHEET, progressBySection),
    [progressBySection]
  );

  const todaySolved = useMemo(
    () => computeSolvedTodayCount(progressBySection),
    [progressBySection]
  );

  const nextUp = useMemo(
    () => findNextUpItem(A2Z_SHEET, progressBySection, settings?.lastOpenedItemId),
    [progressBySection, settings?.lastOpenedItemId]
  );

  const continueHref = nextUp
    ? `/roadmap/a2z${buildA2zHash(nextUp.section.slug)}`
    : '/roadmap/a2z';

  return (
    <Card
      accent="month3"
      radius="md"
      className="mt-5"
      data-testid="a2z-dashboard-card"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <ProgressRing
            value={overall.percent}
            size={84}
            strokeWidth={8}
            month={3}
            sublabel={`${overall.problemsDone}/${overall.problemsTotal}`}
          />

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-month-3 text-white shadow-sm">
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h2 className="font-display text-base font-extrabold text-ink sm:text-lg">
                Striver&apos;s A2Z DSA Sheet
              </h2>
              <Badge variant={todaySolved > 0 ? 'success' : 'info'}>
                {todaySolved} solved today
              </Badge>
              {streaks.currentStreak > 0 && (
                <Badge variant="yellow">
                  <Flame className="mr-1 inline h-3 w-3" aria-hidden="true" />
                  {streaks.currentStreak}d streak
                </Badge>
              )}
            </div>

            {nextUp ? (
              <p className="text-xs text-ink-muted sm:text-sm">
                <span className="font-bold text-ink">Next up ({nextUp.section.title}):</span>{' '}
                <span className="font-semibold text-ink">{nextUp.item.title}</span>
                {nextUp.item.level && (
                  <span className="ml-1.5 text-[11px] font-bold text-ink-muted">
                    · {nextUp.item.level}
                  </span>
                )}
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Every available problem in the A2Z sheet is solved!
              </p>
            )}

            <p className="text-[11px] text-ink-muted">
              {loading
                ? 'Syncing sheet progress…'
                : `${overall.problemsDone} of ${overall.problemsTotal} problems · ${overall.lecturesDone}/${overall.lecturesTotal} theory lessons`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link to={continueHref} className="w-full sm:w-auto">
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="w-full sm:w-auto"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              data-testid="a2z-dashboard-continue"
            >
              Continue
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
