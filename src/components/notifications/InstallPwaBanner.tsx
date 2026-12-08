import { Download, Share, Smartphone, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { usePwaInstall } from '@/hooks/usePwaInstall';

interface InstallPwaBannerProps {
  floatingBottom?: boolean;
  className?: string;
}

export function InstallPwaBanner({
  floatingBottom = false,
  className = '',
}: InstallPwaBannerProps) {
  const {
    isIos,
    canPromptInstall,
    installing,
    showMobileBanner,
    promptInstall,
    dismissBanner,
  } = usePwaInstall();

  if (!showMobileBanner) {
    return null;
  }

  const positionClass = floatingBottom
    ? 'fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 z-[35] mx-auto max-w-md shadow-[0_12px_32px_rgba(215,38,61,0.18)]'
    : 'relative mb-4 shadow-poster';

  return (
    <div
      role="region"
      aria-label="Install AI Roadmap app"
      className={`rounded-poster-sm border border-poster-border bg-white p-3.5 dark:border-white/10 dark:bg-[#181d29] md:hidden ${positionClass} ${className}`}
    >
      <button
        type="button"
        onClick={dismissBanner}
        aria-label="Dismiss install banner"
        className="absolute right-1.5 top-1.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-black/5 hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="flex items-start gap-3 pr-10">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ribbon-red text-white shadow-sm">
          <Smartphone className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-extrabold text-ink">
            Install AI Roadmap App
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            {isIos && !canPromptInstall ? (
              <span className="inline-flex flex-wrap items-center gap-1">
                Tap <Share className="inline h-3.5 w-3.5 text-brand-red" aria-hidden="true" /> Share
                → <strong>Add to Home Screen</strong> for full-screen &amp; push alerts.
              </span>
            ) : (
              'Open full-screen from your Home Screen with offline sync and streak alerts.'
            )}
          </p>
        </div>
      </div>

      {canPromptInstall && (
        <div className="mt-3">
          <Button
            size="md"
            variant="primary"
            loading={installing}
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => void promptInstall()}
            className="min-h-[44px] w-full"
          >
            Install App
          </Button>
        </div>
      )}
    </div>
  );
}
