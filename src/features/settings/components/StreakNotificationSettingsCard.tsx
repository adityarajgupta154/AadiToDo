import {
  AlertTriangle,
  BellRing,
  FlaskConical,
  Music,
  Play,
  Shuffle,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { useAppMode } from '@/hooks/useAppMode';
import { useStreakNotifications } from '@/hooks/useStreakNotifications';
import type { StreakSoundMode } from '@/types';

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  onToggle,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl bg-poster-pink/45 px-4 py-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block cursor-pointer text-sm font-bold text-ink sm:text-xs">
          {label}
        </label>
        <p className="text-xs text-ink-muted sm:text-[11px]">{description}</p>
      </div>
      <div className="inline-flex min-h-[44px] min-w-[48px] shrink-0 items-center justify-end">
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onToggle(!checked)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors after:absolute after:-inset-y-3 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red disabled:cursor-not-allowed disabled:opacity-50 ${
            checked ? 'bg-brand-red' : 'bg-gray-300 dark:bg-white/20'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
              checked ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export function StreakNotificationSettingsCard() {
  const {
    settings,
    report,
    audioState,
    availableSounds,
    praiseSound,
    signInSound,
    activeSoundTrack,
    dailyShuffledTrack,
    simulatedStatus,
    setSimulatedStatus,
    updateSettings,
    previewSoundTrack,
    testNotification,
    stopSound,
    toggleBrowserNotify,
  } = useStreakNotifications();

  const soundMode: StreakSoundMode = settings.soundMode ?? 'shuffle_daily';
  const isAppMode = useAppMode();
  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

  const volumePct = Math.round(settings.volume * 100);
  const browserSupported = typeof window !== 'undefined' && 'Notification' in window;
  const browserPermission = browserSupported ? Notification.permission : 'denied';

  return (
    <Card accent="red" radius="md" className="mt-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-brand-red" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold text-ink">
              Streak Notifications
            </h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Get warned before midnight when your daily study streak is at risk, with daily-shuffled
            alert sounds ({availableSounds.length} tracks) and live progress report.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge
            variant={
              report.status === 'safe'
                ? 'success'
                : report.status === 'at_risk'
                  ? 'danger'
                  : report.status === 'broken'
                    ? 'warning'
                    : 'default'
            }
          >
            Status: {report.status.replace('_', ' ')}
          </Badge>
          {import.meta.env.DEV && simulatedStatus && <Badge variant="info">Simulated</Badge>}
        </div>
      </div>

      {audioState.status === 'missing' && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-poster-border bg-month-1-tint px-4 py-3 text-xs font-semibold text-brand-red-deep"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{audioState.errorMessage}</span>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <ToggleRow
          id="streak-notif-master"
          label="Enable streak notifications"
          description="Master toggle for bell badge dot, auto warning banner, and alerts."
          checked={settings.enabled}
          onToggle={(next) => void updateSettings({ enabled: next })}
        />

        <ToggleRow
          id="streak-notif-sound"
          label="Play alert sound"
          description="Plays rotated alert audio once when opening urgent alerts or after sound unlock."
          checked={settings.playSound}
          disabled={!settings.enabled}
          onToggle={(next) => void updateSettings({ playSound: next })}
        />

        <ToggleRow
          id="streak-notif-report"
          label="Show report with the alert"
          description="Include streak count, today's tasks, week %, DSA & hours in panel."
          checked={settings.showReport}
          disabled={!settings.enabled}
          onToggle={(next) => void updateSettings({ showReport: next })}
        />

        <ToggleRow
          id="streak-notif-browser"
          label="PWA & browser system notifications"
          description={
            isIos && !isAppMode
              ? 'On iPhone Safari, install via Share → Add to Home Screen first to enable notifications.'
              : !browserSupported
                ? 'Not supported in this browser.'
                : browserPermission === 'denied'
                  ? 'Blocked in browser site permissions.'
                  : 'Requests permission when enabled and dispatches OS notifications via the Service Worker while the app is open.'
          }
          checked={settings.browserNotify}
          disabled={!settings.enabled || !browserSupported}
          onToggle={(next) => void toggleBrowserNotify(next)}
        />
      </div>

      <p className="rounded-xl border border-[#F8DC88] bg-month-2-tint/60 px-3.5 py-2.5 text-xs font-medium text-ink dark:border-amber-500/30 dark:bg-amber-500/10">
        Alerts play when the app is open. Background reminders need push notifications (coming later).
      </p>

      {/* Warning time + Volume slider */}
      <div className="grid gap-4 rounded-xl border border-black/5 bg-poster-pink/35 p-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="streak-warn-time"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink-muted"
          >
            Warn me after (local time)
          </label>
          <input
            id="streak-warn-time"
            type="time"
            disabled={!settings.enabled}
            value={settings.warnAfterTime}
            onChange={(e) => {
              if (e.target.value) {
                void updateSettings({ warnAfterTime: e.target.value });
              }
            }}
            className="min-h-[44px] w-full rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-semibold tabular-nums text-ink focus:border-brand-red focus:outline-none disabled:opacity-50 sm:text-sm"
          />
          <p className="mt-1 text-[11px] text-ink-muted">
            Default 9:00 PM (21:00). Treats today as at risk once passed without activity.
          </p>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="streak-volume-slider"
              className="text-xs font-bold uppercase tracking-wider text-ink-muted"
            >
              Alert Volume
            </label>
            <span className="font-display text-xs font-extrabold tabular-nums text-brand-red-deep">
              {volumePct}%
            </span>
          </div>
          <div className="flex min-h-[44px] items-center">
            <input
              id="streak-volume-slider"
              type="range"
              min={0}
              max={100}
              step={5}
              disabled={!settings.enabled || !settings.playSound}
              value={volumePct}
              onChange={(e) => {
                const v = Math.min(1, Math.max(0, Number(e.target.value) / 100));
                void updateSettings({ volume: v });
              }}
              className="h-3 w-full cursor-pointer accent-[#D7263D] disabled:opacity-50"
            />
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              size="md"
              variant="primary"
              leftIcon={<Volume2 className="h-4 w-4" />}
              onClick={() => void testNotification()}
              className="min-h-[44px] w-full sm:min-h-[36px] sm:w-auto"
            >
              Test notification
            </Button>
            {audioState.playing && (
              <Button
                size="md"
                variant="outline"
                leftIcon={<VolumeX className="h-4 w-4" />}
                onClick={stopSound}
                className="min-h-[44px] w-full sm:min-h-[36px] sm:w-auto"
              >
                Stop sound
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Sound Shuffle Mode & 5-Track Playlist */}
      <div className="space-y-3 rounded-xl border border-black/5 bg-poster-pink/35 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shuffle className="h-4 w-4 text-brand-red" aria-hidden="true" />
            <div>
              <div className="text-xs font-extrabold text-ink">Alert Sound Rotation</div>
              <p className="text-[11px] text-ink-muted">
                {soundMode === 'shuffle_daily'
                  ? `Different track every day — today's pick: ${dailyShuffledTrack.label}`
                  : soundMode === 'random'
                    ? 'Picks a random non-repeating track on every alert'
                    : `Fixed track: ${activeSoundTrack.label}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sound rotation mode">
            {(
              [
                { id: 'shuffle_daily', label: 'Daily Shuffle' },
                { id: 'random', label: 'Random' },
                { id: 'fixed', label: 'Single Track' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!settings.enabled || !settings.playSound}
                onClick={() => void updateSettings({ soundMode: opt.id })}
                className={`min-h-[44px] rounded-full px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50 sm:min-h-[32px] sm:px-3 sm:py-1 ${
                  soundMode === opt.id
                    ? 'bg-ribbon-red text-white shadow-sm'
                    : 'border border-poster-border bg-white text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {availableSounds.map((track) => {
            const isPlayingThis = audioState.playing && audioState.currentTrackId === track.id;
            const isTodayPick = soundMode === 'shuffle_daily' && dailyShuffledTrack.id === track.id;
            const isFixedSelected =
              soundMode === 'fixed' && (settings.selectedSoundId ?? 'cidabhi') === track.id;

            return (
              <div
                key={track.id}
                className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                  isPlayingThis || isTodayPick || isFixedSelected
                    ? 'border-brand-red/60 bg-white shadow-sm'
                    : 'border-black/5 bg-white/80'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Music
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isPlayingThis ? 'text-brand-red' : 'text-ink-muted'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-ink">{track.label}</div>
                    {isTodayPick && (
                      <span className="text-[10px] font-extrabold text-brand-red-deep">
                        Today&apos;s shuffle
                      </span>
                    )}
                    {isFixedSelected && (
                      <span className="text-[10px] font-extrabold text-brand-red-deep">
                        Selected
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {soundMode === 'fixed' && !isFixedSelected && (
                    <button
                      type="button"
                      onClick={() => void updateSettings({ selectedSoundId: track.id })}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg px-2.5 py-1 text-xs font-bold text-brand-red-deep hover:bg-month-1-tint sm:min-h-[32px] sm:min-w-[36px] sm:px-2 sm:text-[10.5px]"
                    >
                      Use
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={isPlayingThis ? `Stop ${track.label}` : `Preview ${track.label}`}
                    onClick={() => void previewSoundTrack(track.id)}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors sm:h-8 sm:w-8 sm:rounded-lg ${
                      isPlayingThis
                        ? 'border-brand-red bg-brand-red text-white'
                        : 'border-poster-border bg-poster-pink/55 text-brand-red-deep hover:bg-month-1-tint'
                    }`}
                  >
                    {isPlayingThis ? (
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dedicated completion praise sound */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F8DC88] bg-month-2-tint/70 px-3 py-2 text-xs">
          <div className="min-w-0">
            <div className="font-bold text-ink">
              Completion Sound: <span className="text-brand-red-deep">{praiseSound.label}</span>
            </div>
            <div className="text-[11px] text-ink-muted">
              Auto-plays when completing notification tasks or finishing Today&apos;s Plan.
            </div>
          </div>
          <button
            type="button"
            aria-label={
              audioState.playing && audioState.currentTrackId === praiseSound.id
                ? `Stop ${praiseSound.label}`
                : `Preview ${praiseSound.label}`
            }
            onClick={() => void previewSoundTrack(praiseSound.id)}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors sm:min-h-[32px] sm:min-w-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
              audioState.playing && audioState.currentTrackId === praiseSound.id
                ? 'border-brand-red bg-brand-red text-white'
                : 'border-poster-border bg-white text-brand-red-deep hover:bg-month-1-tint'
            }`}
          >
            {audioState.playing && audioState.currentTrackId === praiseSound.id ? (
              <>
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Preview</span>
              </>
            )}
          </button>
        </div>

        {/* Dedicated Sign-In sound */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-poster-border bg-white/85 px-3 py-2 text-xs">
          <div className="min-w-0">
            <div className="font-bold text-ink">
              Sign-In Sound: <span className="text-brand-red-deep">{signInSound.label}</span>
            </div>
            <div className="text-[11px] text-ink-muted">
              Plays automatically when clicking the Sign In button on the login page.
            </div>
          </div>
          <button
            type="button"
            aria-label={
              audioState.playing && audioState.currentTrackId === signInSound.id
                ? `Stop ${signInSound.label}`
                : `Preview ${signInSound.label}`
            }
            onClick={() => void previewSoundTrack(signInSound.id)}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors sm:min-h-[32px] sm:min-w-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
              audioState.playing && audioState.currentTrackId === signInSound.id
                ? 'border-brand-red bg-brand-red text-white'
                : 'border-poster-border bg-poster-pink/55 text-brand-red-deep hover:bg-month-1-tint'
            }`}
          >
            {audioState.playing && audioState.currentTrackId === signInSound.id ? (
              <>
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Preview</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Testing / QA Simulator (dev builds only) */}
      {import.meta.env.DEV && (
        <div className="rounded-xl border border-dashed border-poster-border bg-white/80 p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
              <FlaskConical className="h-4 w-4 text-brand-red" aria-hidden="true" />
              <span>Preview &amp; Test Streak States</span>
            </div>
            {simulatedStatus && (
              <button
                type="button"
                onClick={() => setSimulatedStatus(null)}
                className="inline-flex min-h-[44px] items-center px-2 text-xs font-bold text-brand-red-deep hover:underline sm:min-h-0 sm:px-0"
              >
                Reset to live ({report.liveStatus})
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
            <Button
              size="md"
              variant={simulatedStatus === 'at_risk' ? 'primary' : 'outline'}
              onClick={() => setSimulatedStatus('at_risk')}
              className="min-h-[44px] w-full sm:min-h-[34px] sm:w-auto"
            >
              Simulate At Risk
            </Button>
            <Button
              size="md"
              variant={simulatedStatus === 'broken' ? 'gold' : 'outline'}
              onClick={() => setSimulatedStatus('broken')}
              className="min-h-[44px] w-full sm:min-h-[34px] sm:w-auto"
            >
              Simulate Broken
            </Button>
            <Button
              size="md"
              variant={simulatedStatus === 'safe' ? 'primary' : 'outline'}
              onClick={() => setSimulatedStatus('safe')}
              className="min-h-[44px] w-full sm:min-h-[34px] sm:w-auto"
            >
              Simulate Safe
            </Button>
            {simulatedStatus && (
              <Button
                size="md"
                variant="ghost"
                onClick={() => setSimulatedStatus(null)}
                className="min-h-[44px] w-full sm:min-h-[34px] sm:w-auto"
              >
                Reset Live
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
