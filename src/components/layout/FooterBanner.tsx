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
        className={`flex w-full flex-col items-center gap-2.5 rounded-poster border border-poster-border/80 bg-white/90 px-4 py-3 text-center shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-[#151a26]/90 sm:flex-row sm:text-left ${
          onShowShortcuts ? 'sm:justify-between' : 'sm:justify-center'
        }`}
      >
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ribbon-red shadow-sm sm:h-9 sm:w-9">
            <EmblemA size={22} variant="on-red" />
          </span>
          <p className="font-display text-[11px] font-bold italic leading-snug text-ink sm:text-sm">
            <span>{line1}</span>{' '}
            <span className="font-black text-brand-red-deep">{line2}</span>
          </p>
        </div>

        {onShowShortcuts && (
          <button
            type="button"
            onClick={onShowShortcuts}
            aria-label="Open keyboard shortcuts and command palette"
            className="hidden min-h-[36px] items-center gap-1.5 rounded-full border border-poster-border bg-poster-pink/60 px-3 py-1 text-[11px] font-bold text-ink transition-colors hover:bg-month-1-tint hover:text-brand-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red md:inline-flex"
          >
            <Keyboard className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
            <kbd className="font-sans">Ctrl+K</kbd>
            <span className="opacity-60">·</span>
            <span>Shortcuts</span>
          </button>
        )}
      </div>
    </footer>
  );
}
