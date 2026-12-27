// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5HG5NH7DIY
import { Download, Share, Smartphone, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { useInstallPrompt } from '@/hooks/usePwaInstall';

interface InstallPwaBannerProps {
  floatingBottom?: boolean;
  className?: string;
}

export function InstallPwaBanner({
  floatingBottom = false,
  className = '',
}: InstallPwaBannerProps) {
  const {
    isIOS,
    canInstall,
    installing,
    showMobileBanner,
    promptInstall,
    dismiss,
    dismissForever,
  } = useInstallPrompt();

  if (!showMobileBanner) {
    return null;
  }

  const positionClass = floatingBottom
    ? 'fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-[35] mx-auto max-w-md notebook-shadow'
    : 'relative mb-4 notebook-shadow';

  return (
    <div
      role="region"
      aria-label="Install AI Roadmap app"
      className={`rounded-[14px] border-[1.25px] border-nb-ink/85 bg-nb-paper p-3.5 lg:hidden ${positionClass} ${className}`}
    >
      <button
        type="button"
        onClick={() => dismiss(3)}
        aria-label="Dismiss install banner"
        className="absolute right-1.5 top-1.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex items-start gap-3 pr-10">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-nb-ink/60 bg-nb-red text-white">
          <Smartphone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-heading text-sm font-bold text-nb-ink">
            Install AI Roadmap App
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-nb-ink-2">
            {isIOS && !canInstall ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                Tap <Share className="inline h-3.5 w-3.5 text-nb-red" aria-hidden="true" /> Share
                → <strong>Add to Home Screen</strong> for full-screen &amp; push alerts.
              </span>
            ) : (
              'Open full-screen from your Home Screen with offline sync and streak alerts.'
            )}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canInstall && (
          <Button
            size="md"
            variant="primary"
            loading={installing}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => void promptInstall()}
            className="min-h-[44px] flex-1 basis-full sm:basis-auto"
          >
            Install App
          </Button>
        )}
        <button
          type="button"
          onClick={() => dismiss(3)}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[10px] border border-nb-border bg-nb-paper-2/60 px-3 text-xs font-semibold text-nb-ink hover:bg-nb-paper-2"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={dismissForever}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] px-2.5 text-xs font-semibold text-nb-ink-2 underline-offset-2 hover:text-nb-ink hover:underline"
        >
          Never show again
        </button>
      </div>
    </div>
  );
}
