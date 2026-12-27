// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-UVOSCNYXQX
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { subDays } from 'date-fns';
import {
  ArrowRight,
  CalendarClock,
  Code2,
  Play,
  Timer,
  Tv,
  Youtube,
} from 'lucide-react';
import { InkProgressBar, MarkerButton, PaperCard, StickerBadge, StickyNote } from '@/components/notebook';
import { CODEHELP_JAVA_PLAYLIST } from '@/data/playlists/codehelpJava';
import { useLeetCode, useLogs, useRoadmapMetrics, useTasks, useWeeks } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { formatDateKey, getDeadlineCountdown } from '@/utils/progress';

/**
 * Below-the-fold Dashboard notebook widgets (DESIGN.md 7.1):
 * Focus timer card, Weekly activity mini-calendar, Upcoming deadlines,
 * Recent DSA activity, Playlist watch-next, Weekly story card, Today's note.
 */
export function DashboardNotebookWidgets() {
  const { tasks } = useTasks();
  const { weeks } = useWeeks();
  const { questions } = useLeetCode();
  const { logs } = useLogs();
  const { currentWeekIndex, activityMap, weekProgress } = useRoadmapMetrics();
  const openFocusWithTask = useRoadmapStore((s) => s.openFocusWithTask);
  const setWeeklyStoryOpen = useRoadmapStore((s) => s.setWeeklyStoryOpen);
  const pomodoro = useRoadmapStore((s) => s.pomodoro);

  const today = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(today);
  const todayLog = useMemo(() => logs.find((l) => l.date === todayKey), [logs, todayKey]);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(today, 6 - i);
      const key = formatDateKey(d);
      const info = activityMap.get(key);
      return {
        key,
        label: new Intl.DateTimeFormat('en-US', { weekday: 'narrow' }).format(d),
        dayNum: d.getDate(),
        active: Boolean(info?.active),
        hoursStudied: info?.hoursStudied ?? 0,
        isToday: key === todayKey,
      };
    });
  }, [activityMap, today, todayKey]);

  const upcomingWeeks = useMemo(() => {
    return weeks
      .filter((w) => w.index >= currentWeekIndex)
      .slice(0, 3)
      .map((w) => ({
        ...w,
        countdown: getDeadlineCountdown(
          w.startDate,
          w.endDate,
          (weekProgress[w.id]?.percent ?? 0) >= 100
        ),
      }));
  }, [weeks, currentWeekIndex, weekProgress]);

  const recentDsa = useMemo(() => {
    return [...questions]
      .sort((a, b) => (b.solvedAt || b.createdAt || '').localeCompare(a.solvedAt || a.createdAt || ''))
      .slice(0, 4);
  }, [questions]);

  const nextLectureTask = useMemo(() => {
    return (
      tasks
        .filter((t) => !t.done && (t.source === 'codehelp-java' || typeof t.lectureNo === 'number'))
        .sort((a, b) => (a.lectureNo ?? 999) - (b.lectureNo ?? 999))[0] ?? null
    );
  }, [tasks]);

  const nextLectureUrl = useMemo(() => {
    if (!nextLectureTask?.lectureNo) return `https://www.youtube.com/playlist?list=${CODEHELP_JAVA_PLAYLIST.playlistId}`;
    const lec = CODEHELP_JAVA_PLAYLIST.lectures.find((l) => l.lectureNo === nextLectureTask.lectureNo);
    if (!lec) return `https://www.youtube.com/playlist?list=${CODEHELP_JAVA_PLAYLIST.playlistId}`;
    return `https://www.youtube.com/playlist?list=${CODEHELP_JAVA_PLAYLIST.playlistId}&index=${lec.playlistIndex}`;
  }, [nextLectureTask]);

  const isTimerRunning = pomodoro.endTimestamp !== null && pomodoro.pausedRemainingMs === null;

  return (
    <section
      aria-label="Notebook overview widgets"
      className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      {/* 1. Focus Timer Card */}
      <PaperCard tint="paper" padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-nb-ink-2">
              Focus Desk
            </p>
            <h3 className="mt-0.5 font-heading text-base font-bold text-nb-ink">
              {isTimerRunning ? 'Session in progress' : `${pomodoro.focusMinutes || 25} / ${pomodoro.breakMinutes || 5} Pomodoro`}
            </h3>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-nb-border bg-[var(--tint-rose)] text-nb-red">
            <Timer className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="text-xs text-nb-ink-2">
          Distraction-free writing desk with ambient sound and automatic study-log tracking.
        </p>
        <div className="flex items-center justify-between gap-2">
          <MarkerButton variant="primary" size="sm" onClick={() => openFocusWithTask()}>
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {isTimerRunning ? 'Resume Focus' : 'Open Focus Mode'}
          </MarkerButton>
          <span className="font-mono text-[11px] text-nb-ink-2">
            {(todayLog?.hoursStudied ?? 0).toFixed(1)}h today
          </span>
        </div>
      </PaperCard>

      {/* 2. Weekly Activity Mini-Calendar */}
      <PaperCard tint="paper" padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-nb-ink-2">
              Last 7 Days
            </p>
            <h3 className="mt-0.5 font-heading text-base font-bold text-nb-ink">
              Weekly Activity
            </h3>
          </div>
          <Link to="/log" className="font-mono text-[11px] font-semibold text-nb-red hover:underline">
            Full Log →
          </Link>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {last7Days.map((d) => (
            <div
              key={d.key}
              className={`flex flex-col items-center justify-center rounded-[8px] border py-2 text-center ${
                d.active
                  ? 'border-nb-sage bg-[var(--tint-sage)] text-[#1D4E2B] dark:text-[#BBF7D0]'
                  : d.isToday
                    ? 'border-nb-ink/60 bg-[var(--tint-yellow)] text-nb-ink'
                    : 'border-nb-line bg-nb-paper-2/60 text-nb-ink-2'
              }`}
              title={`${d.key}: ${d.hoursStudied.toFixed(1)}h`}
            >
              <span className="font-mono text-[10px] font-medium">{d.label}</span>
              <span className="mt-0.5 font-heading text-xs font-bold">{d.dayNum}</span>
            </div>
          ))}
        </div>
        <p className="font-mono text-[11px] text-nb-ink-2">
          {last7Days.filter((d) => d.active).length}/7 active study days this week
        </p>
      </PaperCard>

      {/* 3. Playlist Watch Next */}
      <PaperCard tint="sky" padding="md" className="flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-nb-ink-2">
              CodeHelp Java DSA
            </p>
            <h3 className="mt-0.5 line-clamp-2 font-heading text-sm font-bold text-nb-ink">
              {nextLectureTask ? nextLectureTask.title : 'Playlist up to date!'}
            </h3>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-nb-ink/30 bg-nb-paper text-nb-red">
            <Youtube className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <a
            href={nextLectureUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-nb-ink/70 bg-nb-paper px-3 text-xs font-semibold text-nb-ink hover:bg-nb-paper-2"
          >
            Watch Next
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <Link to={`/week/${currentWeekIndex}`} className="font-mono text-[11px] text-nb-ink-2 hover:text-nb-ink">
            Week {currentWeekIndex}
          </Link>
        </div>
      </PaperCard>

      {/* 4. Upcoming Deadlines */}
      <PaperCard tint="paper" padding="md" className="flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-heading text-base font-bold text-nb-ink">
            <CalendarClock className="h-4 w-4 text-nb-red" aria-hidden="true" />
            Upcoming Deadlines
          </h3>
          <Link to="/roadmap" className="font-mono text-[11px] text-nb-red hover:underline">
            Roadmap →
          </Link>
        </div>
        <ul className="space-y-2">
          {upcomingWeeks.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-2 border-b border-nb-line/70 pb-1.5 last:border-0 last:pb-0">
              <Link to={`/week/${w.index}`} className="min-w-0 truncate text-xs font-semibold text-nb-ink hover:text-nb-red">
                W{w.index}: {w.title}
              </Link>
              <StickerBadge tone={w.index === currentWeekIndex ? 'sky' : 'neutral'} className="shrink-0">
                {w.countdown.label}
              </StickerBadge>
            </li>
          ))}
        </ul>
      </PaperCard>

      {/* 5. Recent DSA Activity */}
      <PaperCard tint="paper" padding="md" className="flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-heading text-base font-bold text-nb-ink">
            <Code2 className="h-4 w-4 text-nb-red" aria-hidden="true" />
            Recent DSA Activity
          </h3>
          <Link to="/dsa" className="font-mono text-[11px] text-nb-red hover:underline">
            Journal →
          </Link>
        </div>
        {recentDsa.length === 0 ? (
          <p className="text-xs text-nb-ink-2">No problems logged yet. Start from DSA Journal or A2Z Sheet.</p>
        ) : (
          <ul className="space-y-1.5">
            {recentDsa.map((q) => (
              <li key={q.id} className="flex items-center justify-between gap-2 border-b border-nb-line/70 pb-1.5 last:border-0 last:pb-0">
                <span className="min-w-0 truncate text-xs font-medium text-nb-ink">{q.title}</span>
                <StickerBadge
                  tone={q.difficulty === 'Easy' ? 'sage' : q.difficulty === 'Hard' ? 'rose' : 'yellow'}
                  className="shrink-0"
                >
                  {q.difficulty}
                </StickerBadge>
              </li>
            ))}
          </ul>
        )}
      </PaperCard>

      {/* 6. Weekly Story + Today's Note Sticky */}
      <div className="flex flex-col gap-3">
        <StickyNote tint="sticky" tilt={-1} className="p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-nb-ink-2">
              Today&apos;s Note
            </p>
            <Link to="/log" className="font-mono text-[10.5px] font-semibold text-nb-red hover:underline">
              Edit →
            </Link>
          </div>
          <p className="mt-1 font-hand text-xl font-bold leading-snug text-nb-ink">
            {todayLog?.note?.trim()
              ? todayLog.note.trim()
              : 'Write one tiny takeaway after today’s session.'}
          </p>
        </StickyNote>

        <PaperCard tint="lavender" padding="sm" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-heading text-sm font-bold text-nb-ink">Weekly Story</p>
            <p className="truncate text-[11px] text-nb-ink-2">Swipeable wrap-up &amp; Polaroid share card</p>
          </div>
          <MarkerButton variant="secondary" size="sm" onClick={() => setWeeklyStoryOpen(true)}>
            <Tv className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
            Open
          </MarkerButton>
        </PaperCard>
        <div className="hidden">
          <InkProgressBar value={100} />
        </div>
      </div>
    </section>
  );
}
