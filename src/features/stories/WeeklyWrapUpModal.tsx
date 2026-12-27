// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VJBEGILUEL
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { subDays } from 'date-fns';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Share2,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { Button, Mascot, useToast } from '@/components/ui';
import { useGamificationStats } from '@/components/gamification/useGamificationStats';
import { useAuth } from '@/features/auth/useAuth';
import {
  useLeetCode,
  useLogs,
  useRoadmapMetrics,
  useTasks,
} from '@/hooks/useRoadmapData';
import { playSfx } from '@/lib/soundPack';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { formatDateKey } from '@/utils/progress';
import { shareOrDownloadCardPng } from '@/utils/shareCardPng';
import { getTaskCompletedDateKey } from '@/utils/studyStats';

const SUNDAY_PROMPT_KEY = 'ai-roadmap-sunday-story-seen';

export function WeeklyWrapUpModal() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const open = useRoadmapStore((s) => s.weeklyStoryOpen);
  const setOpen = useRoadmapStore((s) => s.setWeeklyStoryOpen);
  const { xp } = useGamificationStats();
  const { overall, streaks, currentWeekIndex } = useRoadmapMetrics();
  const { tasks } = useTasks();
  const { questions } = useLeetCode();
  const { logs } = useLogs();

  const [slideIdx, setSlideIdx] = useState(0);
  const [sharing, setSharing] = useState(false);
  const autoCheckedRef = useRef<string | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  // Auto-open once per Sunday when signed in
  useEffect(() => {
    if (!user || !profile) return;
    const today = new Date();
    const todayKey = formatDateKey(today);
    if (today.getDay() !== 0) return;
    if (autoCheckedRef.current === `${user.uid}:${todayKey}`) return;
    autoCheckedRef.current = `${user.uid}:${todayKey}`;

    try {
      const seen = window.localStorage.getItem(SUNDAY_PROMPT_KEY);
      if (seen !== todayKey) {
        window.localStorage.setItem(SUNDAY_PROMPT_KEY, todayKey);
        setOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [profile, setOpen, user]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSlideIdx(0);
  }, [setOpen]);

  const summary = useMemo(() => {
    const today = new Date();
    const last7Keys = new Set<string>();
    for (let i = 0; i < 7; i += 1) {
      last7Keys.add(formatDateKey(subDays(today, i)));
    }

    const weekLogs = logs.filter((l) => last7Keys.has(l.date));
    const hoursStudied = weekLogs.reduce((acc, l) => acc + l.hoursStudied, 0);

    let bestDayDate = '—';
    let bestDayHours = 0;
    for (const l of weekLogs) {
      if (l.hoursStudied > bestDayHours) {
        bestDayHours = l.hoursStudied;
        bestDayDate = l.date;
      }
    }

    const tasksDoneThisWeek = tasks.filter((t) => {
      if (!t.done) return false;
      const key = getTaskCompletedDateKey(t.completedAt);
      return Boolean(key && last7Keys.has(key));
    }).length;

    const dsaThisWeek = questions.filter((q) => q.solvedAt && last7Keys.has(q.solvedAt));
    const dsaBreakdown = {
      Easy: dsaThisWeek.filter((q) => q.difficulty === 'Easy').length,
      Medium: dsaThisWeek.filter((q) => q.difficulty === 'Medium').length,
      Hard: dsaThisWeek.filter((q) => q.difficulty === 'Hard').length,
    };

    // Determine weakest topic from Revisit/Stuck items or lowest count tag
    const weakTags = new Map<string, number>();
    for (const q of questions) {
      if (q.status === 'Revisit' || q.status === 'Stuck') {
        const tag = q.topicTags[0] || 'Recursion & DP';
        weakTags.set(tag, (weakTags.get(tag) ?? 0) + 1);
      }
    }
    let weakestTopic = 'Dynamic Programming';
    let highestRevisit = 0;
    weakTags.forEach((cnt, tag) => {
      if (cnt > highestRevisit) {
        highestRevisit = cnt;
        weakestTopic = tag;
      }
    });

    const mascotLine =
      hoursStudied >= 14
        ? 'Aag laga di Hero! Over 14h logged this week! 🔥'
        : tasksDoneThisWeek >= 5
          ? 'Solid momentum! Ek aur week crush kiya! 🚀'
          : 'Har roz 25 min Focus block lock karo — momentum wapas aayega! 💪';

    return {
      hoursStudied: Math.round(hoursStudied * 10) / 10,
      tasksDoneThisWeek,
      dsaTotalThisWeek: dsaThisWeek.length,
      dsaBreakdown,
      bestDayDate,
      bestDayHours: Math.round(bestDayHours * 10) / 10,
      weakestTopic,
      mascotLine,
    };
  }, [logs, questions, tasks]);

  const totalSlides = 5;

  const goNext = () => {
    playSfx('pop');
    setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
  };

  const goPrev = () => {
    playSfx('pop');
    setSlideIdx((i) => Math.max(0, i - 1));
  };

  // Keyboard support
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose, open]);

  const handleSharePng = async () => {
    if (sharing) return;
    setSharing(true);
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
        hoursThisWeek: summary.hoursStudied,
      });
      playSfx('levelUp', true);
      toast.success(
        outcome === 'shared'
          ? 'Progress Card shared! 🚀'
          : outcome === 'downloaded'
            ? 'Share Card PNG downloaded! 🖼️'
            : 'Share cancelled.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create PNG card.');
    } finally {
      setSharing(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weekly Wrap-Up Story"
      data-testid="weekly-story-modal"
      onPointerDown={(e) => {
        swipeStartXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipeStartXRef.current === null) return;
        const delta = e.clientX - swipeStartXRef.current;
        swipeStartXRef.current = null;
        if (delta < -50) goNext();
        else if (delta > 50) goPrev();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070B16]/95 px-4 py-6 text-white backdrop-blur-md"
    >
      <div className="relative flex h-full max-h-[680px] w-full max-w-md flex-col justify-between overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-gradient-to-b from-[#1A2142] via-[#131831] to-[#2B0C18] p-5 shadow-2xl">
        {/* Top segmented progress bars */}
        <div>
          <div className="mb-3 grid grid-cols-5 gap-1.5">
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Story slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className="h-1.5 overflow-hidden rounded-full bg-white/20"
              >
                <span
                  className={`block h-full rounded-full transition-all duration-300 ${
                    idx <= slideIdx ? 'w-full bg-amber-300' : 'w-0 bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              Weekly Wrap-Up · Slide {slideIdx + 1}/{totalSlides}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close weekly wrap-up"
              data-testid="weekly-story-close"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Slide Body */}
        <div
          data-testid={`story-slide-${slideIdx}`}
          className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center"
        >
          {slideIdx === 0 && (
            <>
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/25 bg-brand-red/30 shadow-lg">
                <Clock className="h-10 w-10 text-amber-300" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                7-Day Focus Time
              </p>
              <h2 className="font-display text-5xl font-black tabular-nums text-white">
                {summary.hoursStudied} hrs
              </h2>
              <p className="max-w-xs text-sm font-medium text-slate-200">
                Studied over the last 7 days while holding Level {xp.level} ({xp.levelName}).
              </p>
            </>
          )}

          {slideIdx === 1 && (
            <>
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/25 bg-sky-500/25 shadow-lg">
                <Target className="h-10 w-10 text-sky-300" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-sky-300">
                Tasks &amp; DSA Solved
              </p>
              <h2 className="font-display text-4xl font-black text-white">
                {summary.tasksDoneThisWeek} Tasks · {summary.dsaTotalThisWeek} DSA
              </h2>
              <div className="grid w-full grid-cols-3 gap-2 pt-2 text-xs font-extrabold">
                <div className="rounded-xl bg-emerald-500/20 p-2.5 text-emerald-300">
                  Easy: {summary.dsaBreakdown.Easy}
                </div>
                <div className="rounded-xl bg-amber-500/20 p-2.5 text-amber-300">
                  Med: {summary.dsaBreakdown.Medium}
                </div>
                <div className="rounded-xl bg-rose-500/20 p-2.5 text-rose-300">
                  Hard: {summary.dsaBreakdown.Hard}
                </div>
              </div>
            </>
          )}

          {slideIdx === 2 && (
            <>
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-white/25 bg-amber-500/25 shadow-lg">
                <Flame className="h-10 w-10 text-brand-red" />
              </div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                Peak Momentum
              </p>
              <h2 className="font-display text-4xl font-black text-white">
                {streaks.longestStreak}d Best Streak
              </h2>
              <p className="text-sm font-semibold text-slate-200">
                Current Streak: <span className="text-amber-300">{streaks.currentStreak} days</span>
              </p>
              <p className="rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-slate-200">
                Best Single Day: {summary.bestDayDate} ({summary.bestDayHours}h)
              </p>
            </>
          )}

          {slideIdx === 3 && (
            <>
              <Mascot mood="cheering" size="lg" />
              <p className="text-xs font-extrabold uppercase tracking-widest text-purple-300">
                Spotlight &amp; Weak Topic
              </p>
              <h2 className="font-display text-2xl font-black text-white">
                Focus Topic: {summary.weakestTopic}
              </h2>
              <p className="max-w-xs rounded-2xl border border-white/15 bg-white/10 p-3.5 text-sm font-bold text-amber-100">
                &ldquo;{summary.mascotLine}&rdquo;
              </p>
            </>
          )}

          {slideIdx === 4 && (
            <>
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-2 border-amber-300 bg-brand-red/30 shadow-lg">
                <Trophy className="h-10 w-10 text-amber-300" />
              </div>
              <h2 className="font-display text-3xl font-black text-white">
                Share Your Hero Card!
              </h2>
              <p className="max-w-xs text-xs font-medium text-slate-200">
                Generates a crisp PNG poster with your Waterfill A logo, streak flame, Level &amp; Week progress.
              </p>
              <Button
                variant="gold"
                size="lg"
                disabled={sharing}
                onClick={() => void handleSharePng()}
                data-testid="story-share-png-btn"
              >
                <Share2 className="h-4 w-4" />
                {sharing ? 'Generating PNG...' : 'Share Progress PNG'}
              </Button>
            </>
          )}
        </div>

        {/* Bottom Prev/Next Tap Controls */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={goPrev}
            data-testid="story-prev-btn"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-extrabold text-white transition hover:bg-white/20 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>

          {slideIdx < totalSlides - 1 ? (
            <button
              type="button"
              onClick={goNext}
              data-testid="story-next-btn"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-amber-300 bg-brand-red px-5 text-xs font-extrabold text-white shadow-[0_3px_0_rgba(0,0,0,0.45)] transition hover:brightness-110"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-emerald-400 bg-emerald-600 px-5 text-xs font-extrabold text-white"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
