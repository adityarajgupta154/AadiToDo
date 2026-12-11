import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export type BootPhase = 'shell' | 'auth' | 'data';

const PHASE_PROGRESS: Record<BootPhase, number> = {
  shell: 0.25,
  auth: 0.6,
  data: 0.92,
};

const HINGLISH_STATUS_LINES = [
  'Tera mission control ready ho raha hai…',
  'Roadmap, streaks aur quests sync ho rahe…',
  'Bas ek second — focus mode taiyaar hai!',
];

/**
 * Lightweight standalone boot splash screen (zero store or Framer dependency).
 * Renders a crisp single-wave SVG Waterfill "A" logo + focused bot emblem + progress bar,
 * showing rotating Hinglish messages and a slow-load (> 3s) retry control.
 */
export function AppSplashScreen({
  label,
  phase = 'auth',
  progress,
  onRetry,
}: {
  label?: string;
  phase?: BootPhase;
  progress?: number;
  onRetry?: () => void;
}) {
  const [easedProgress, setEasedProgress] = useState(progress ?? PHASE_PROGRESS[phase]);
  const [lineIdx, setLineIdx] = useState(0);
  const [slowLoading, setSlowLoading] = useState(false);

  useEffect(() => {
    const target = progress ?? PHASE_PROGRESS[phase];
    let raf = 0;
    const startVal = easedProgress;
    const start = performance.now();
    const duration = 340;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const next = startVal + (target - startVal) * (1 - Math.pow(1 - t, 3));
      setEasedProgress(next);
      if (t < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, progress]);

  useEffect(() => {
    const rotateId = window.setInterval(() => {
      if (!document.hidden) {
        setLineIdx((i) => (i + 1) % HINGLISH_STATUS_LINES.length);
      }
    }, 1800);
    const slowId = window.setTimeout(() => {
      setSlowLoading(true);
    }, 3000);
    return () => {
      window.clearInterval(rotateId);
      window.clearTimeout(slowId);
    };
  }, []);

  const activeProgress = Math.max(0.1, Math.min(1, progress ?? easedProgress));
  const fillTopY = 92 - activeProgress * 82;
  const pct = Math.round(activeProgress * 100);
  const displayLabel = slowLoading
    ? 'Net slow lag raha hai, thoda ruko…'
    : label || HINGLISH_STATUS_LINES[lineIdx];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="app-splash-screen"
      className="min-h-dvh-fallback relative flex flex-col items-center justify-center bg-poster-bg px-6 text-center dark:bg-[#0B1020]"
    >
      <div className="relative z-10 flex max-w-xs flex-col items-center">
        {/* Lightweight comic hero card combining single-wave Waterfill "A" + focused bot badge */}
        <div className="comic-sticker relative flex items-center gap-3.5 rounded-poster-lg bg-white px-6 py-5 dark:border-amber-400/70 dark:bg-[#141B30]">
          {/* Single-wave lightweight Waterfill A */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 100 100"
            fill="none"
            className="shrink-0 overflow-hidden"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="boot-a-clip">
                <path
                  d="M50 8 L86 88 H68 L61 70 H39 L32 88 H14 L50 8 Z M43 56 H57 L50 36 Z"
                  fillRule="evenodd"
                />
              </clipPath>
              <linearGradient id="boot-a-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#D7263D" />
              </linearGradient>
            </defs>
            <path
              d="M50 8 L86 88 H68 L61 70 H39 L32 88 H14 L50 8 Z M43 56 H57 L50 36 Z"
              fillRule="evenodd"
              className="fill-rose-50 dark:fill-[#1B2440]"
            />
            <g clipPath="url(#boot-a-clip)">
              <g
                style={{
                  transform: `translate3d(0, ${fillTopY}px, 0)`,
                  transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <g
                  className="u3-water-wave"
                  style={{ animation: 'waterWaveDrift 1.9s linear infinite' }}
                >
                  <path
                    d="M0 5 Q8 10 16 5 T32 5 T48 5 T64 5 T80 5 T96 5 T112 5 T128 5 V110 H0 Z"
                    fill="url(#boot-a-grad)"
                  />
                </g>
              </g>
            </g>
            <path
              d="M50 8 L86 88 H68 L61 70 H39 L32 88 H14 L50 8 Z M43 56 H57 L50 36 Z"
              fillRule="evenodd"
              stroke="#1F2430"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </svg>

          {/* Compact focused Mascot SVG */}
          <svg
            width="54"
            height="54"
            viewBox="0 0 120 120"
            fill="none"
            className="shrink-0"
            aria-hidden="true"
          >
            <ellipse cx="60" cy="110" rx="28" ry="5" fill="#1F2430" opacity="0.16" />
            <path
              d="M34 66 C24 78, 22 95, 29 102 L48 94 L72 94 L91 102 C98 95, 96 78, 86 66 Z"
              fill="#D7263D"
              stroke="#1F2430"
              strokeWidth="3.5"
            />
            <rect
              x="36"
              y="62"
              width="48"
              height="38"
              rx="18"
              fill="#FFFFFF"
              stroke="#1F2430"
              strokeWidth="3.5"
            />
            <circle cx="60" cy="80" r="10" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
            <path d="M60 74 L63 80 L60 86 L57 80 Z" fill="#FFFBEB" />
            <rect
              x="29"
              y="22"
              width="62"
              height="44"
              rx="20"
              fill="#FFFFFF"
              stroke="#1F2430"
              strokeWidth="3.5"
            />
            <rect x="37" y="31" width="46" height="26" rx="12" fill="#182032" />
            {/* Focused brow/visor eyes */}
            <rect x="44" y="40" width="12" height="5" rx="2.5" fill="#38BDF8" />
            <rect x="64" y="40" width="12" height="5" rx="2.5" fill="#38BDF8" />
            <circle cx="60" cy="11" r="6" fill="#F5B301" stroke="#1F2430" strokeWidth="2.5" />
          </svg>
        </div>

        <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          <span className="text-brand-red">AI</span> Roadmap Tracker
        </h1>
        <p className="mt-1.5 text-xs font-bold text-ink-muted">{displayLabel}</p>

        <div
          aria-hidden="true"
          className="mt-4 h-2.5 w-44 overflow-hidden rounded-full border-2 border-[#1F2430] bg-white dark:border-amber-400/55 dark:bg-[#141a29]"
        >
          <div
            className="h-full rounded-full bg-ribbon-red transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="mt-1 text-[10.5px] font-bold tabular-nums text-ink-muted">{pct}%</span>

        {slowLoading && (
          <button
            type="button"
            onClick={() => (onRetry ? onRetry() : window.location.reload())}
            className="toy-pressable toy-pressable-red mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
            data-testid="boot-retry-btn"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
