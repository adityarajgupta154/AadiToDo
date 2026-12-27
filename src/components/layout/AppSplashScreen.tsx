// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6XQNPNM3IO
import { InkProgressBar } from '@/components/notebook';
import { SketchLoader } from '@/motion/sketchbook';

export type BootPhase = 'shell' | 'auth' | 'data';

interface AppSplashScreenProps {
  label?: string;
  phase?: BootPhase;
  progress?: number;
  onRetry?: () => void;
}

export function AppSplashScreen({
  label,
  phase = 'auth',
  progress = 0.6,
  onRetry,
}: AppSplashScreenProps) {
  const percent = Math.max(10, Math.min(100, Math.round(progress * 100)));
  const caption =
    label ??
    (phase === 'auth'
      ? 'Notebook khol rahe hain...'
      : 'Tumhara roadmap sync ho raha hai...');

  return (
    <div
      role="status"
      aria-live="polite"
      className="notebook-desk-bg fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center"
    >
      <div className="w-full max-w-xs rounded-[14px] border-[1.25px] border-nb-ink/80 bg-nb-paper p-6 notebook-shadow">
        <div className="mx-auto mb-3 flex justify-center">
          <SketchLoader size={56} />
        </div>
        <h1 className="font-hand text-3xl font-bold text-nb-ink">AI Roadmap</h1>
        <p className="mt-0.5 font-mono text-[11px] text-nb-ink-2">My Engineering Journal</p>
        <div className="mt-4">
          <InkProgressBar value={percent} />
        </div>
        <p className="mt-2.5 text-xs font-medium text-nb-ink-2">{caption}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 text-xs font-semibold text-nb-red underline"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
