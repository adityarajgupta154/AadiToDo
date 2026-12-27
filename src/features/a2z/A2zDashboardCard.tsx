// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XGWZYIXMLI
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Flame, Sparkles } from 'lucide-react';
import { InkRing, MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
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
    <PaperCard
      tint="sky"
      padding="md"
      className="mt-4"
      data-testid="a2z-dashboard-card"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <InkRing
            value={overall.percent}
            size={74}
            label={`${overall.percent}%`}
          />

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] border border-nb-ink/30 bg-nb-paper text-nb-ink">
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <h2 className="font-heading text-base font-bold text-nb-ink sm:text-lg">
                Striver&apos;s A2Z DSA Sheet
              </h2>
              <StickerBadge tone={todaySolved > 0 ? 'sage' : 'sky'}>
                {todaySolved} solved today
              </StickerBadge>
              {streaks.currentStreak > 0 && (
                <StickerBadge tone="yellow">
                  <Flame className="h-3 w-3 text-nb-red" aria-hidden="true" />
                  {streaks.currentStreak}d
                </StickerBadge>
              )}
            </div>

            {nextUp ? (
              <p className="text-xs text-nb-ink-2 sm:text-sm">
                <span className="font-semibold text-nb-ink">Next up ({nextUp.section.title}):</span>{' '}
                <span className="font-medium text-nb-ink">{nextUp.item.title}</span>
                {nextUp.item.level && (
                  <span className="ml-1.5 font-mono text-[11px] text-nb-ink-2">
                    · {nextUp.item.level}
                  </span>
                )}
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4E2B] dark:text-[#BBF7D0]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Every available problem in the A2Z sheet is solved!
              </p>
            )}

            <p className="font-mono text-[11px] text-nb-ink-2">
              {loading
                ? 'Syncing sheet progress…'
                : `${overall.problemsDone}/${overall.problemsTotal} problems · ${overall.lecturesDone}/${overall.lecturesTotal} theory`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link to={continueHref} className="w-full sm:w-auto">
            <MarkerButton
              type="button"
              variant="primary"
              size="sm"
              className="w-full sm:w-auto"
              data-testid="a2z-dashboard-continue"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MarkerButton>
          </Link>
        </div>
      </div>
    </PaperCard>
  );
}
