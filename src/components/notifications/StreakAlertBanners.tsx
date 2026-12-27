// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-72O7ENPHJG
import { Link } from 'react-router-dom';
import { AnimatePresence, m as motion } from 'framer-motion';
import { Volume2, VolumeX, X } from 'lucide-react';
import { Badge, Button, Mascot, TouchTarget } from '@/components/ui';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { useStreakNotifications } from '@/hooks/useStreakNotifications';
import { useRoadmapStore } from '@/store/useRoadmapStore';

function PulseVoiceButton({
  playing,
  onPlay,
  onStop,
  reduced,
  fullWidthMobile = true,
}: {
  playing: boolean;
  onPlay: () => void;
  onStop: () => void;
  reduced: boolean;
  fullWidthMobile?: boolean;
}) {
  if (playing) {
    return (
      <Button
        size="md"
        variant="outline"
        leftIcon={<VolumeX className="h-4 w-4 shrink-0" />}
        onClick={onStop}
        className={`min-h-[48px] sm:min-h-[40px] ${fullWidthMobile ? 'w-full sm:w-auto' : ''}`}
      >
        Stop Voice
      </Button>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${
        fullWidthMobile ? 'w-full sm:w-auto' : ''
      }`}
    >
      {!reduced && (
        <motion.span
          aria-hidden="true"
          animate={{ x: [0, 4, 0] }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
          className="hidden select-none text-base leading-none sm:inline"
        >
          👉
        </motion.span>
      )}
      <div className={`relative inline-flex ${fullWidthMobile ? 'w-full sm:w-auto' : ''}`}>
        <Button
          size="md"
          variant="primary"
          leftIcon={<Volume2 className="h-4 w-4 shrink-0" />}
          onClick={onPlay}
          className={`relative min-h-[48px] whitespace-normal text-center leading-tight sm:min-h-[40px] sm:whitespace-nowrap ${
            fullWidthMobile ? 'w-full sm:w-auto' : ''
          }`}
        >
          Voice Suno (Click Here)
        </Button>
      </div>
    </div>
  );
}

export function StreakAlertBanners() {
  const reduced = usePrefersReducedMotion();
  const setPendingStreakTaskPraise = useRoadmapStore((s) => s.setPendingStreakTaskPraise);
  const {
    user,
    displayName,
    loading,
    settings,
    report,
    message,
    isSnoozed,
    audioState,
    enableSoundPromptDismissed,
    autoAlertDismissed,
    enableSoundFromGesture,
    dismissEnableSoundPrompt,
    dismissAutoAlert,
    playSoundNow,
    stopSound,
    togglePanel,
  } = useStreakNotifications();

  if (!user || loading) return null;

  const firstName = (displayName || 'Builder').split(' ')[0];

  const showUrgentBanner =
    settings.enabled &&
    !isSnoozed &&
    !autoAlertDismissed &&
    (report.status === 'at_risk' || report.status === 'broken');

  const showUnlockPrompt =
    settings.enabled &&
    settings.playSound &&
    !audioState.unlocked &&
    audioState.status !== 'missing' &&
    !enableSoundPromptDismissed &&
    !showUrgentBanner;

  const isBroken = report.status === 'broken';

  return (
    <div className="mb-3 space-y-3">
      {/* Post-login Special Voice Prompt Banner (mobile-first vertical card -> horizontal sm+) */}
      <AnimatePresence>
        {showUnlockPrompt && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0.08 : 0.2 }}
            className="relative flex flex-col gap-3 rounded-[12px] border border-nb-yellow bg-[var(--tint-yellow)] p-4 notebook-shadow sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <TouchTarget
              onClick={dismissEnableSoundPrompt}
              aria-label="Dismiss special voice prompt"
              className="absolute right-1.5 top-1.5 text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink"
            >
              <X className="h-4 w-4" />
            </TouchTarget>

            <div className="flex min-w-0 flex-1 items-start gap-3 pr-10 sm:pr-0">
              <motion.div
                animate={
                  reduced
                    ? undefined
                    : { x: [0, -2, 2, -1.5, 1.5, 0], rotate: [0, -3, 3, -2, 2, 0] }
                }
                transition={
                  reduced ? undefined : { duration: 0.75, repeat: Infinity, repeatDelay: 3.5 }
                }
                className="shrink-0"
              >
                <Mascot mood="worried" size="sm" animate={false} />
              </motion.div>
              <div className="min-w-0 flex-1 [overflow-wrap:break-word]">
                <h2 className="font-heading text-base font-bold leading-snug text-nb-ink">
                  <span className="sm:hidden">
                    Streak tut gaya? <span className="whitespace-nowrap">Voice suno 🔊</span>
                  </span>
                  <span className="hidden sm:inline">
                    {firstName} ji, agar aapka streak tut gaya ho — aapke liye yahan pe special
                    kuch hai!
                  </span>
                </h2>
                <p className="mt-1 text-sm font-medium leading-snug text-nb-ink-2">
                  Special voice message sunne aur daily alerts on karne ke liye voice button par
                  click karein.
                </p>
              </div>
            </div>

            <div className="w-full shrink-0 sm:w-auto sm:pr-10">
              <PulseVoiceButton
                playing={audioState.playing}
                onPlay={() => void enableSoundFromGesture(true)}
                onStop={stopSound}
                reduced={reduced}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-Alert Streak Banner when status is at_risk or broken */}
      <AnimatePresence>
        {showUrgentBanner && (
          <motion.div
            role="alert"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: reduced ? 0.08 : 0.22 }}
            className={`relative flex flex-col gap-3.5 rounded-[12px] border p-4 notebook-shadow sm:gap-4 ${
              isBroken
                ? 'border-nb-yellow bg-[var(--tint-yellow)]'
                : 'border-nb-rose bg-[var(--tint-rose)]'
            }`}
          >
            <TouchTarget
              onClick={dismissAutoAlert}
              aria-label="Dismiss streak alert banner"
              className="absolute right-1.5 top-1.5 text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink"
            >
              <X className="h-4 w-4" />
            </TouchTarget>

            <div className="flex min-w-0 items-start gap-3 pr-10">
              <motion.div
                animate={
                  reduced
                    ? undefined
                    : { x: [0, -2, 2, -1.5, 1.5, 0], rotate: [0, -3, 3, -2, 2, 0] }
                }
                transition={
                  reduced ? undefined : { duration: 0.75, repeat: Infinity, repeatDelay: 3.5 }
                }
                className="shrink-0"
              >
                <Mascot mood="worried" size="sm" animate={false} />
              </motion.div>

              <div className="min-w-0 flex-1 [overflow-wrap:break-word]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={isBroken ? 'warning' : 'danger'}>
                    {isBroken ? 'Streak Tut Gayi!' : 'Streak At Risk'}
                  </Badge>
                  {import.meta.env.DEV && report.isSimulated && <Badge variant="info">Simulated</Badge>}
                </div>

                <p className="mt-1.5 font-heading text-base font-bold leading-snug text-nb-ink">
                  <span className="sm:hidden">
                    {isBroken ? (
                      <>
                        Streak tut gaya! <span className="whitespace-nowrap">Voice suno 🔊</span>
                      </>
                    ) : (
                      <>
                        {report.currentStreak}d streak at risk!{' '}
                        <span className="whitespace-nowrap">Voice suno 🔊</span>
                      </>
                    )}
                  </span>
                  <span className="hidden sm:inline">
                    {isBroken
                      ? `${firstName} ji, aapka streak tut gaya hai! Aapke liye yahan pe special kuch hai 🎁`
                      : `${firstName} ji, aapka ${report.currentStreak} din ka streak tutne wala hai! Aapke liye yahan pe special kuch hai 🎁`}
                  </span>
                </p>

                <p className="mt-1 text-sm font-medium leading-snug text-nb-ink-2">
                  {message.body}
                </p>

                {audioState.status === 'missing' && (
                  <p className="mt-1 text-xs font-semibold text-brand-red-deep">
                    {audioState.errorMessage}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {settings.playSound && audioState.status !== 'missing' && (
                <PulseVoiceButton
                  playing={audioState.playing}
                  onPlay={() => void playSoundNow()}
                  onStop={stopSound}
                  reduced={reduced}
                />
              )}

              <Button
                size="md"
                variant="gold"
                onClick={() => void togglePanel()}
                className="min-h-[48px] w-full sm:min-h-[40px] sm:w-auto"
              >
                Open Report
              </Button>

              <Link
                to={`/week/${report.currentWeekIndex}`}
                onClick={() => {
                  setPendingStreakTaskPraise(true);
                  dismissAutoAlert();
                }}
                className="w-full sm:w-auto"
              >
                <Button
                  size="md"
                  variant="outline"
                  className="min-h-[48px] w-full sm:min-h-[40px] sm:w-auto"
                >
                  Complete a task now
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
