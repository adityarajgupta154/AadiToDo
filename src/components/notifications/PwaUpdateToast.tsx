// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PKTC5UHIHX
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
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-4 right-4 z-[60] mx-auto max-w-md rounded-[12px] border-[1.25px] border-nb-ink/85 bg-nb-paper p-3.5 notebook-shadow lg:bottom-6 lg:left-auto lg:right-5"
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-nb-ink/30 bg-[var(--tint-rose)] text-nb-red">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-xs font-bold text-nb-ink sm:text-sm">
              Update available
            </p>
            <p className="truncate text-[11px] text-nb-ink-2">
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
            className="min-h-[44px] sm:min-h-[38px]"
          >
            Refresh
          </Button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Dismiss update notification"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-nb-ink-2 hover:bg-nb-paper-2 hover:text-nb-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
