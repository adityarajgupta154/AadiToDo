import { useEffect, useState } from 'react';
import { Mascot } from '@/components/ui/Mascot';
import { OrbitText, WaterfillLogo } from '@/motion';
import { PosterBackground } from './HeaderDecorators';

/**
 * Themed branded splash screen displayed while Firebase auth/data resolves,
 * filling the WaterfillLogo smoothly with orbiting mission text.
 */
export function AppSplashScreen({
  label = 'Loading Mission Control...',
  progress,
}: {
  label?: string;
  progress?: number;
}) {
  const [easedProgress, setEasedProgress] = useState(progress ?? 0.12);

  useEffect(() => {
    if (progress !== undefined) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1100;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 0.14 + (1 - Math.pow(1 - t, 3)) * 0.86;
      setEasedProgress(eased);
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [progress]);

  const activeProgress = progress ?? easedProgress;

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-dvh-fallback relative flex flex-col items-center justify-center bg-poster-bg px-6 text-center dark:bg-[#0B1020]"
    >
      <PosterBackground />
      <div className="relative z-10 flex flex-col items-center">
        <div className="comic-sticker flex items-center justify-center rounded-poster-lg bg-white px-5 py-4 dark:bg-[#181d29]">
          <OrbitText
            text="INITIALIZING MISSION CONTROL • LOADING ROADMAP"
            radius={62}
            speed={16}
            fontSize={7.5}
            colour="#D7263D"
            ariaLabel="Initializing Mission Control and loading roadmap"
          >
            <div className="flex flex-col items-center gap-1">
              <WaterfillLogo
                progress={activeProgress}
                size={52}
                shape="logo"
                month={1}
                label={`App loading splash at ${Math.round(activeProgress * 100)}%`}
              />
              <Mascot mood="thinking" size={44} animate={false} />
            </div>
          </OrbitText>
        </div>
        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          <span className="text-brand-red">AI</span> Roadmap Tracker
        </h1>
        <p className="mt-1.5 text-xs font-bold text-ink-muted">{label}</p>
        <div
          aria-hidden="true"
          className="mt-5 h-2 w-36 overflow-hidden rounded-full border-2 border-[#1F2430] bg-white dark:border-amber-400/50 dark:bg-[#141a29]"
        >
          <div
            className="h-full rounded-full bg-ribbon-red transition-[width] duration-200"
            style={{ width: `${Math.round(activeProgress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
