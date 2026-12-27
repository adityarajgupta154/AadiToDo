// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WYLVYPL7AZ
import { useState } from 'react';
import { Calendar, Flame, Share2 } from 'lucide-react';
import { HandDrawnUnderline, StatTile, StickyNote } from '@/components/notebook';
import { MascotReactions, StickyDrop } from '@/motion/sketchbook';
import { Mascot, useToast } from '@/components/ui';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { useAuth } from '@/features/auth/useAuth';
import { useStreakNotifications } from '@/hooks/useStreakNotifications';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { shareOrDownloadCardPng } from '@/utils/shareCardPng';

export function HeroPoster() {
  const [showMilestoneBubble, setShowMilestoneBubble] = useState(false);
  const toast = useToast();
  const { profile } = useAuth();
  const { xp } = useGamificationStats();
  const { overall, currentWeekIndex, streaks, hoursSummary } = useRoadmapMetrics();
  const { questions } = useLeetCode();
  const { report: streakReport } = useStreakNotifications();

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const subtitleText =
    streakReport.status === 'broken'
      ? 'A fresh page starts today — pick one small task.'
      : streakReport.status === 'at_risk'
        ? 'Your streak needs one quick session today.'
        : 'Your AI Engineering journey is on track.';

  const mascotMood =
    streakReport.status === 'safe'
      ? 'celebrating'
      : streakReport.status === 'at_risk' || streakReport.status === 'broken'
        ? 'worried'
        : 'happy';

  const handleSharePng = async () => {
    try {
      const outcome = await shareOrDownloadCardPng({
        displayName: profile?.displayName ?? 'AI Builder',
        level: xp.level,
        levelName: xp.levelName,
        totalXp: xp.totalXp,
        streakDays: streaks.currentStreak,
        overallPercent: overall.percent,
        currentWeekIndex,
        tasksDone: overall.done,
        tasksTotal: overall.total,
        dsaSolved: questions.filter((q) => q.status === 'Solved').length,
      });
      if (outcome !== 'cancelled') {
        toast.success(outcome === 'shared' ? 'Shared Hero Card!' : 'Hero Card PNG downloaded!');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate Share Card PNG.');
    }
  };

  const nextMilestone = Math.min(100, (Math.floor(overall.percent / 10) + 1) * 10);
  const speechText =
    overall.percent >= 100
      ? '100% complete! 🎉'
      : `${overall.percent}% overall · Next milestone ${nextMilestone}%`;

  const studyDisplay =
    hoursSummary.totalHours >= 10
      ? `${Math.round(hoursSummary.totalHours)}h`
      : `${hoursSummary.totalHours.toFixed(1)}h`;

  return (
    <section aria-label="Dashboard greeting and stats" className="pb-2 pt-1">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Date + Caveat Greeting + Subtitle + 3 StatTiles */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-nb-ink-2">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{todayFormatted}</span>
              </p>

              <h1 className="mt-1 font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px] lg:text-[46px]">
                <span className="relative inline-block">
                  Let&apos;s build something.
                  <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
                </span>
              </h1>

              <p className="mt-2 max-w-xl text-sm font-medium text-nb-ink-2 sm:text-[15px]">
                {subtitleText}
              </p>
            </div>

            {/* Mobile right: compact Streak sticky note + Mascot */}
            <div className="flex shrink-0 flex-col items-end gap-1.5 lg:hidden">
              <StickyNote tint="sticky" tilt={2} className="px-2.5 py-1.5 text-center">
                <div className="font-hand text-xl font-bold leading-none text-nb-ink">
                  {streaks.currentStreak} {streaks.currentStreak === 1 ? 'Day' : 'Days'}
                </div>
                <div className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold uppercase text-nb-ink-2">
                  <span>Streak</span>
                  <Flame className="h-3 w-3 text-nb-red" aria-hidden="true" />
                </div>
              </StickyNote>
              <button
                type="button"
                onClick={() => setShowMilestoneBubble((v) => !v)}
                aria-label={`Overall roadmap progress ${overall.percent}%. Tap for milestone`}
                className="rounded-xl p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60"
              >
                <Mascot
                  mood={mascotMood}
                  size="sm"
                  speech={showMilestoneBubble ? speechText : undefined}
                />
              </button>
            </div>
          </div>

          {/* Three StatTiles in ONE row on mobile & desktop */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <StatTile
              tint="rose"
              value={`${overall.percent}%`}
              label="Roadmap"
              className="px-2 py-3 sm:px-4 sm:py-4"
            />
            <StatTile
              tint="sky"
              value={xp.totalXp.toLocaleString()}
              label="Total XP"
              className="px-2 py-3 sm:px-4 sm:py-4"
            />
            <StatTile
              tint="yellow"
              value={studyDisplay}
              label="Study Time"
              className="px-2 py-3 sm:px-4 sm:py-4"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSharePng()}
              data-testid="hero-share-png-btn"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-nb-border bg-nb-paper px-3 py-1 text-xs font-semibold text-nb-ink transition-colors hover:bg-nb-paper-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60"
            >
              <Share2 className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
              <span>Share Progress Card</span>
            </button>
            <span className="font-mono text-[11px] uppercase tracking-wide text-nb-ink-2">
              Week {currentWeekIndex} of 24 · {overall.done}/{overall.total} tasks
            </span>
          </div>
        </div>

        {/* Desktop right: Yellow tilted Streak StickyNote + Mascot */}
        <div className="hidden shrink-0 flex-col items-end justify-between gap-3 pt-1 lg:flex lg:w-[220px]">
          <StickyDrop tilt={2}>
            <StickyNote tint="sticky" tilt={0} tape className="px-4 py-2.5 text-center">
              <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
                {streaks.currentStreak} {streaks.currentStreak === 1 ? 'Day' : 'Days'}
              </div>
              <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wide text-nb-ink-2">
                <span>Streak</span>
                <Flame className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
              </div>
            </StickyNote>
          </StickyDrop>

          <MascotReactions>
            <button
              type="button"
              onClick={() => setShowMilestoneBubble((v) => !v)}
              aria-label={`Overall roadmap progress ${overall.percent}%. Tap for next milestone`}
              className="rounded-2xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60"
            >
              <Mascot
                mood={mascotMood}
                size="lg"
                speech={showMilestoneBubble ? speechText : undefined}
                speechPlacement="top"
              />
            </button>
          </MascotReactions>
        </div>
      </div>

      {showMilestoneBubble && (
        <div role="status" className="sr-only">
          {speechText}
        </div>
      )}
    </section>
  );
}
