import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Code2 } from 'lucide-react';

export function RoadmapModeSwitch() {
  const { pathname } = useLocation();
  const isA2z = pathname.startsWith('/roadmap/a2z');

  return (
    <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-30 -mx-4 mb-4 bg-[#FDF7F7] px-4 py-1.5 md:static md:mx-0 md:bg-transparent md:px-0 md:py-0 dark:bg-[#0B0F1A] dark:md:bg-transparent">
      <div
        role="tablist"
        aria-label="Roadmap mode"
        className="inline-flex w-full items-center gap-1.5 rounded-2xl border-2 border-[#1F2430]/20 bg-white p-1.5 shadow-sticker-sm sm:w-auto dark:border-amber-500/35 dark:bg-[#141B30]"
      >
        <Link
          to="/roadmap"
          role="tab"
          aria-selected={!isA2z}
          data-testid="roadmap-tab-24w"
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition-all sm:flex-initial sm:text-sm ${
            !isA2z
              ? 'border-2 border-[#1F2430] bg-brand-red text-white shadow-[0_3px_0_0_#9E172A]'
              : 'text-ink-muted hover:bg-black/5 hover:text-ink dark:hover:bg-white/10'
          }`}
        >
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>24-Week Plan</span>
        </Link>

        <Link
          to="/roadmap/a2z"
          role="tab"
          aria-selected={isA2z}
          data-testid="roadmap-tab-a2z"
          className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-extrabold transition-all sm:flex-initial sm:text-sm ${
            isA2z
              ? 'border-2 border-[#1F2430] bg-brand-red text-white shadow-[0_3px_0_0_#9E172A]'
              : 'text-ink-muted hover:bg-black/5 hover:text-ink dark:hover:bg-white/10'
          }`}
        >
          <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>A2Z Sheet</span>
        </Link>
      </div>
    </div>
  );
}
