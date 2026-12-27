// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6GZVWKIAC4
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BellOff,
  Clock,
  Code2,
  Flame,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Badge, Button, Checkbox, Mascot, ProgressBar, PulseFlame, type MonthNumber } from '@/components/ui';
import { useToggleTask } from '@/hooks/useRoadmapData';
import { useStreakNotifications } from '@/hooks/useStreakNotifications';
import { useRoadmapStore } from '@/store/useRoadmapStore';

const STATUS_STYLE = {
  safe: {
    badgeVariant: 'success' as const,
    badgeLabel: 'Safe',
    boxClass: 'border-[#B7E4BC] bg-month-5-tint',
  },
  at_risk: {
    badgeVariant: 'danger' as const,
    badgeLabel: 'At Risk',
    boxClass: 'border-poster-border bg-month-1-tint',
  },
  broken: {
    badgeVariant: 'warning' as const,
    badgeLabel: 'Broken',
    boxClass: 'border-[#F8DC88] bg-month-2-tint/80',
  },
  none: {
    badgeVariant: 'default' as const,
    badgeLabel: 'No Streak Yet',
    boxClass: 'border-black/10 bg-poster-pink/45',
  },
};

export function NotificationPanel() {
  const reduced = useReducedMotion();
  const toggleTask = useToggleTask();
  const setPendingStreakTaskPraise = useRoadmapStore((s) => s.setPendingStreakTaskPraise);
  const {
    user,
    displayName,
    settings,
    report,
    message,
    isSnoozed,
    audioState,
    activeSoundTrack,
    panelOpen,
    otherRemindersCount,
    setSimulatedStatus,
    closePanel,
    playSoundNow,
    triggerPraiseSound,
    stopSound,
    snoozeOneHour,
    clearSnooze,
  } = useStreakNotifications();

  useEffect(() => {
    if (!panelOpen) return;
    const lockBody = window.innerWidth < 768;
    const prevOverflow = document.body.style.overflow;
    if (lockBody) {
      document.body.style.overflow = 'hidden';
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePanel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (lockBody) {
        document.body.style.overflow = prevOverflow;
      }
      window.removeEventListener('keydown', onKey);
    };
  }, [closePanel, panelOpen]);

  if (!user) return null;

  const ui = STATUS_STYLE[report.status];
  const firstName = (displayName || 'Builder').split(' ')[0];
  const monthNum = Math.min(6, Math.max(1, Math.ceil(report.currentWeekIndex / 4))) as MonthNumber;
  const dsaPct =
    report.dsaTarget > 0 ? Math.min(100, Math.round((report.dsaSolved / report.dsaTarget) * 100)) : 0;

  const snoozeTimeText =
    isSnoozed && typeof settings.snoozedUntil === 'number'
      ? new Date(settings.snoozedUntil).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

  return (
    <AnimatePresence>
      {panelOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-start md:justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={closePanel}
            className="fixed inset-0 overscroll-contain bg-ink/40 backdrop-blur-[2px] md:bg-transparent md:backdrop-blur-none"
            aria-hidden="true"
          />

          {/* Panel (Bottom sheet on mobile < md, anchored dropdown on desktop md+) */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label="Streak notifications and report"
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.98 }
            }
            transition={{ duration: reduced ? 0.08 : 0.2, ease: 'easeOut' }}
            className="relative z-10 flex max-h-[90vh] max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-poster-lg border border-poster-border bg-white shadow-poster md:mr-5 md:mt-[4.25rem] md:max-h-[82vh] md:max-h-[82dvh] md:w-[410px] md:rounded-poster"
          >
            {/* Mobile bottom-sheet pill */}
            <div className="flex justify-center pt-2 md:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-gray-300" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-black/5 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-extrabold text-ink">
                  Streak Notifications
                </h2>
                <Badge variant={ui.badgeVariant}>{ui.badgeLabel}</Badge>
                {import.meta.env.DEV && report.isSimulated && <Badge variant="info">Simulated</Badge>}
                {isSnoozed && <Badge variant="default">Snoozed {snoozeTimeText}</Badge>}
              </div>

              <button
                type="button"
                onClick={closePanel}
                aria-label="Close notifications"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-gray-100 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overscroll-sheet flex-1 space-y-3 overflow-y-auto p-4">
              {!settings.enabled && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-gray-50 px-3 py-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Alerts muted in Settings
                  </span>
                  <Link
                    to="/settings"
                    onClick={closePanel}
                    className="font-bold text-brand-red-deep hover:underline"
                  >
                    Enable
                  </Link>
                </div>
              )}

              {/* Hinglish Status Alert Box */}
              <div className={`rounded-poster-sm border-2 p-3.5 ${ui.boxClass}`}>
                <div className="flex items-start gap-2.5">
                  <Mascot
                    mood={
                      report.status === 'safe'
                        ? 'celebrating'
                        : report.status === 'at_risk' || report.status === 'broken'
                          ? 'worried'
                          : 'happy'
                    }
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-ink">
                      {report.status === 'broken'
                        ? `${firstName} ji, aapka streak tut gaya hai! Special kuch hai 👇`
                        : report.status === 'at_risk'
                          ? `${firstName} ji, streak khatre me hai! Special voice suno 👇`
                          : message.title}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold leading-relaxed text-ink">
                      {message.body}
                    </p>
                  </div>
                </div>

                {audioState.status === 'missing' && (
                  <p className="mt-2 rounded-lg bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-brand-red-deep">
                    {audioState.errorMessage}
                  </p>
                )}

                {/* Audio & Snooze controls */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {audioState.playing ? (
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<VolumeX className="h-3.5 w-3.5" />}
                      onClick={stopSound}
                    >
                      Stop sound
                    </Button>
                  ) : (
                    settings.playSound &&
                    audioState.status !== 'missing' && (
                      <div className="relative inline-flex items-center gap-1">
                        {!reduced && (report.status === 'at_risk' || report.status === 'broken') && (
                          <motion.span
                            aria-hidden="true"
                            animate={{ x: [0, 4, 0] }}
                            transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
                            className="text-sm select-none"
                          >
                            👉
                          </motion.span>
                        )}
                        <Button
                          size="sm"
                          variant={
                            report.status === 'at_risk' || report.status === 'broken'
                              ? 'primary'
                              : 'ghost'
                          }
                          leftIcon={
                            <Volume2
                              className={`h-3.5 w-3.5 ${
                                !reduced &&
                                (report.status === 'at_risk' || report.status === 'broken')
                                  ? 'animate-pulse'
                                  : ''
                              }`}
                            />
                          }
                          onClick={() => void playSoundNow()}
                        >
                          Voice Suno
                        </Button>
                      </div>
                    )
                  )}

                  {isSnoozed ? (
                    <Button size="sm" variant="outline" onClick={() => void clearSnooze()}>
                      Unsnooze
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Clock className="h-3.5 w-3.5" />}
                      onClick={() => void snoozeOneHour()}
                    >
                      Snooze 1 hour
                    </Button>
                  )}

                  {settings.playSound && (
                    <span className="ml-auto rounded-full bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-ink-muted">
                      {audioState.playing && audioState.currentTrackLabel
                        ? `Playing: ${audioState.currentTrackLabel}`
                        : settings.soundMode === 'random'
                          ? 'Mode: Random Shuffle'
                          : `Today: ${activeSoundTrack.label}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Daily Progress Report Card */}
              {settings.showReport && (
                <div className="space-y-3 rounded-poster-sm border border-poster-border/75 bg-poster-pink/35 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-extrabold uppercase tracking-wider text-brand-red-deep">
                      Today&apos;s Streak Report
                    </span>
                    <span className="text-[11px] font-semibold text-ink-muted">
                      Warn after {settings.warnAfterTime}
                    </span>
                  </div>

                  {/* 4 compact KPIs */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-black/5 bg-white px-3 py-2">
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>Current Streak</span>
                        <PulseFlame active={report.currentStreak > 0}>
                          <Flame className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                        </PulseFlame>
                      </div>
                      <div className="mt-0.5 font-display text-base font-extrabold tabular-nums text-ink">
                        {report.currentStreak}d
                      </div>
                    </div>

                    <div className="rounded-xl border border-black/5 bg-white px-3 py-2">
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>Longest Streak</span>
                        <Trophy className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                      </div>
                      <div className="mt-0.5 font-display text-base font-extrabold tabular-nums text-ink">
                        {report.longestStreak}d
                      </div>
                    </div>

                    <div className="rounded-xl border border-black/5 bg-white px-3 py-2">
                      <div className="text-[11px] text-ink-muted">Tasks Today / Pending</div>
                      <div className="mt-0.5 font-display text-sm font-extrabold tabular-nums text-ink">
                        {report.tasksDoneToday} done · {report.pendingTasksToday.length} left
                      </div>
                    </div>

                    <div className="rounded-xl border border-black/5 bg-white px-3 py-2">
                      <div className="text-[11px] text-ink-muted">Hours Today / Target</div>
                      <div className="mt-0.5 font-display text-sm font-extrabold tabular-nums text-ink">
                        {report.hoursToday}h / {report.dailyTargetHours}h
                      </div>
                    </div>
                  </div>

                  {/* Week progress & DSA vs target bars */}
                  <div className="space-y-2 rounded-xl border border-black/5 bg-white px-3 py-2.5">
                    <ProgressBar
                      value={report.weekProgressPercent}
                      variant="month"
                      month={monthNum}
                      size="sm"
                      showLabel
                      label={`Week ${report.currentWeekIndex} (${report.weekProgressDone}/${report.weekProgressTotal} tasks)`}
                    />
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <Code2 className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                      <ProgressBar
                        value={dsaPct}
                        variant="poster"
                        size="sm"
                        showLabel
                        label={`DSA Target (${report.dsaSolved}/${report.dsaTarget})`}
                      />
                    </div>
                  </div>

                  {/* Pending task names from current week (clickable checkboxes) */}
                  <div className="rounded-xl border border-black/5 bg-white px-3 py-2.5">
                    <div className="mb-1.5 text-[11px] font-bold text-ink">
                      Pending in W{report.currentWeekIndex} ({report.pendingTasksToday.length})
                    </div>
                    {report.pendingTasksToday.length === 0 ? (
                      <p className="text-[11px] font-medium text-[#15803D] dark:text-emerald-300">
                        All tasks in Week {report.currentWeekIndex} are finished!
                      </p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {report.pendingTasksToday.slice(0, 4).map((t) => (
                          <li key={t.id}>
                            <Checkbox
                              month={monthNum}
                              checked={t.done}
                              onChange={(checked) => {
                                if (checked) {
                                  if (report.status === 'at_risk' || report.status === 'broken') {
                                    setSimulatedStatus('safe');
                                  }
                                  void triggerPraiseSound('Shabas beta! Notification task complete!');
                                }
                                void toggleTask(t.id, checked);
                              }}
                              label={t.title}
                              className="w-full"
                            />
                          </li>
                        ))}
                        {report.pendingTasksToday.length > 4 && (
                          <li className="text-[11px] font-semibold text-ink-muted">
                            + {report.pendingTasksToday.length - 4} more pending task(s)
                          </li>
                        )}
                      </ul>
                    )}
                  </div>

                  <Link
                    to={`/week/${report.currentWeekIndex}`}
                    onClick={() => {
                      setPendingStreakTaskPraise(true);
                      closePanel();
                    }}
                    className="block"
                  >
                    <Button
                      variant="primary"
                      size="md"
                      className="w-full"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Complete a task now
                    </Button>
                  </Link>
                </div>
              )}

              {otherRemindersCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/5 bg-gray-50 px-3 py-2 text-xs">
                  <span className="min-w-0 font-medium text-ink-muted">
                    {otherRemindersCount} active DSA/Sunday reminder(s)
                  </span>
                  <Link
                    to="/dsa"
                    onClick={closePanel}
                    className="font-bold text-brand-red-deep hover:underline"
                  >
                    Open DSA Queue →
                  </Link>
                </div>
              )}
            </div>

            {/* Sticky quick action row (Stop sound / Snooze) */}
            <div className="flex flex-wrap items-center gap-2 border-t border-black/10 bg-white/95 px-4 py-2.5 backdrop-blur-sm">
              {audioState.playing ? (
                <Button
                  size="sm"
                  variant="primary"
                  leftIcon={<VolumeX className="h-4 w-4" />}
                  onClick={stopSound}
                  className="min-h-[44px] flex-1"
                >
                  Stop sound
                </Button>
              ) : (
                settings.playSound &&
                audioState.status !== 'missing' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void playSoundNow()}
                    className="min-h-[44px] flex-1"
                  >
                    Voice Suno
                  </Button>
                )
              )}

              {isSnoozed ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void clearSnooze()}
                  className="min-h-[44px] flex-1"
                >
                  Unsnooze
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<Clock className="h-4 w-4" />}
                  onClick={() => void snoozeOneHour()}
                  className="min-h-[44px] flex-1"
                >
                  Snooze 1h
                </Button>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-black/5 bg-gray-50/80 px-4 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-xs md:pb-2">
              <Link
                to="/settings"
                onClick={closePanel}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-ink-muted hover:text-brand-red-deep"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Notification Settings</span>
              </Link>
              <Link
                to="/log"
                onClick={closePanel}
                className="inline-flex min-h-[44px] items-center font-bold text-brand-red-deep hover:underline"
              >
                Log Hours →
              </Link>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
