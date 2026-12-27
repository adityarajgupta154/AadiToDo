// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-SK2EAUMZJF
import { Keyboard } from 'lucide-react';
import { EmblemA } from './EmblemA';

export interface FooterBannerProps {
  line1?: string;
  line2?: string;
  className?: string;
  onShowShortcuts?: () => void;
}

export function FooterBanner({
  line1 = 'Consistent Effort Today =',
  line2 = 'A Dream Career Tomorrow',
  className = '',
  onShowShortcuts,
}: FooterBannerProps) {
  return (
    <footer className={`w-full py-2 ${className}`}>
      <div
        className={`flex w-full flex-col items-center gap-2.5 rounded-[12px] border border-nb-line bg-nb-paper-2/75 px-4 py-3 text-center sm:flex-row sm:text-left ${
          onShowShortcuts ? 'sm:justify-between' : 'sm:justify-center'
        }`}
      >
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
          <EmblemA size={28} />
          <p className="font-hand text-base font-semibold leading-snug text-nb-ink sm:text-lg">
            <span>{line1}</span>{' '}
            <span className="text-nb-red">{line2}</span>
          </p>
        </div>

        {onShowShortcuts && (
          <button
            type="button"
            onClick={onShowShortcuts}
            aria-label="Open keyboard shortcuts and command palette"
            className="hidden min-h-[36px] items-center gap-1.5 rounded-full border border-nb-border bg-nb-paper px-3 py-1 text-[11px] font-semibold text-nb-ink transition-colors hover:bg-nb-paper-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-red/60 md:inline-flex"
          >
            <Keyboard className="h-3.5 w-3.5 text-nb-red" aria-hidden="true" />
            <kbd className="font-mono">Ctrl+K</kbd>
            <span className="opacity-50">·</span>
            <span>Shortcuts</span>
          </button>
        )}
      </div>
    </footer>
  );
}
