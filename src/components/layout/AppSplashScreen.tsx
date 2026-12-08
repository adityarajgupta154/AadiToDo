import { Mascot } from '@/components/ui/Mascot';
import { PosterBackground } from './HeaderDecorators';

/**
 * Themed branded splash screen displayed while Firebase auth resolves, preventing any blank white flash.
 */
export function AppSplashScreen({ label = 'Loading Mission Control...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-dvh-fallback relative flex flex-col items-center justify-center bg-poster-bg px-6 text-center dark:bg-[#0B1020]"
    >
      <PosterBackground />
      <div className="relative z-10 flex flex-col items-center">
        <div className="comic-sticker flex items-center justify-center rounded-poster-lg bg-white px-6 py-4 dark:bg-[#181d29]">
          <Mascot mood="thinking" size="lg" speech="Gear up, Hero! ⚡" speechPlacement="top" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          <span className="text-brand-red">AI</span> Roadmap Tracker
        </h1>
        <p className="mt-1.5 text-xs font-bold text-ink-muted">{label}</p>
        <div
          aria-hidden="true"
          className="mt-5 h-2 w-36 overflow-hidden rounded-full border-2 border-[#1F2430] bg-white dark:border-amber-400/50 dark:bg-[#141a29]"
        >
          <div className="skeleton-shimmer relative h-full w-full rounded-full bg-ribbon-red" />
        </div>
      </div>
    </div>
  );
}
