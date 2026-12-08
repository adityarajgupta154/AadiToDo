import { EmblemA } from './EmblemA';
import { PosterBackground } from './HeaderDecorators';

/**
 * Themed branded splash screen displayed while Firebase auth resolves, preventing any blank white flash.
 */
export function AppSplashScreen({ label = 'Loading Mission Control...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-dvh-fallback relative flex flex-col items-center justify-center bg-poster-bg px-6 text-center dark:bg-[#0E1118]"
    >
      <PosterBackground />
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-poster-border bg-white shadow-poster dark:border-white/10 dark:bg-[#181d29]">
          <EmblemA size={48} variant="on-light" />
        </div>
        <h1 className="mt-5 font-display text-xl font-black italic tracking-tight text-ink sm:text-2xl">
          <span className="text-brand-red">AI</span> Roadmap Tracker
        </h1>
        <p className="mt-1.5 text-xs font-semibold text-ink-muted">{label}</p>
        <div
          aria-hidden="true"
          className="mt-5 h-1 w-32 overflow-hidden rounded-full bg-poster-border/60 dark:bg-white/10"
        >
          <div className="skeleton-shimmer relative h-full w-full rounded-full bg-ribbon-red/80" />
        </div>
      </div>
    </div>
  );
}
