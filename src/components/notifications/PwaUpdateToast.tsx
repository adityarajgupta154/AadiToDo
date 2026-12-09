import { useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui';

interface PwaWindow extends Window {
  __pendingPwaUpdate?: () => void;
}

export function PwaUpdateToast() {
  const [visible, setVisible] = useState(
    () => typeof window !== 'undefined' && Boolean((window as PwaWindow).__pendingPwaUpdate)
  );
  const applyRef = useRef<(() => void) | null>(
    typeof window !== 'undefined' ? ((window as PwaWindow).__pendingPwaUpdate ?? null) : null
  );

  useEffect(() => {
    const onUpdateAvailable = (e: Event) => {
      const detail = (e as CustomEvent<{ apply?: () => void }>).detail;
      if (detail?.apply) {
        applyRef.current = detail.apply;
      }
      setVisible(true);
    };

    window.addEventListener('pwa-update-available', onUpdateAvailable);
    return () => window.removeEventListener('pwa-update-available', onUpdateAvailable);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="toy-speech-bubble fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-4 right-4 z-[80] mx-auto max-w-md rounded-2xl bg-white p-3.5 dark:bg-[#181d29] md:bottom-6 md:left-auto md:right-5"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-month-1-tint text-brand-red">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-xs font-extrabold text-ink sm:text-sm">
              Update available
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              Refresh to load the latest app version.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setVisible(false);
              applyRef.current?.();
            }}
            className="min-h-[44px] sm:min-h-[36px]"
          >
            Refresh
          </Button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Dismiss update notification"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-ink-muted hover:bg-black/5 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
