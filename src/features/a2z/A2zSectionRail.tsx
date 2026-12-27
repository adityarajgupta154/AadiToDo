// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-A2UXZ2ZQKE
import { memo, useState } from 'react';
import { ArrowDown, List } from 'lucide-react';
import { BottomSheet } from '@/components/ui';
import type { A2zSectionProgressSummary } from '@/data/a2z/progress';
import type { A2zSection } from '@/data/a2z/types';

export interface A2zSectionRailProps {
  sections: A2zSection[];
  sectionSummaries: Record<string, A2zSectionProgressSummary>;
  activeSectionId: string;
  onJumpToSection: (section: A2zSection) => void;
  onJumpNextUnsolved?: () => void;
  hasNextUnsolved?: boolean;
}

function MiniProgressRing({ percent }: { percent: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const dash = c - (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="3"
      />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        stroke={percent === 100 ? '#16A34A' : '#D7263D'}
        strokeWidth="3"
        strokeDasharray={c}
        strokeDashoffset={dash}
        strokeLinecap="round"
      />
    </svg>
  );
}

export const A2zSectionRail = memo(function A2zSectionRail({
  sections,
  sectionSummaries,
  activeSectionId,
  onJumpToSection,
  onJumpNextUnsolved,
  hasNextUnsolved = false,
}: A2zSectionRailProps) {
  const [jumpSheetOpen, setJumpSheetOpen] = useState(false);

  return (
    <>
      {/* Mobile / Tablet: horizontal scrollable section chips + Jump to section sheet */}
      <div className="mb-4 flex items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setJumpSheetOpen(true)}
          data-testid="a2z-mobile-jump-btn"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] border border-nb-ink/75 bg-[var(--tint-yellow)] px-3 py-2 text-xs font-semibold text-nb-ink"
        >
          <List className="h-4 w-4" aria-hidden="true" />
          <span>Sections</span>
        </button>

        <div
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1"
          role="navigation"
          aria-label="A2Z sheet sections"
        >
          {sections.map((sec) => {
            const summary = sectionSummaries[sec.id];
            const isActive = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onJumpToSection(sec)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'border-nb-ink bg-nb-red text-white'
                    : 'border-nb-border bg-nb-paper text-nb-ink hover:bg-nb-paper-2'
                }`}
              >
                <span className="whitespace-nowrap">{sec.title}</span>
                <span className="tabular-nums opacity-80">
                  {summary?.problemsDone ?? 0}/{summary?.problemsTotal ?? sec.declaredCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <BottomSheet
        open={jumpSheetOpen}
        onClose={() => setJumpSheetOpen(false)}
        title="Jump to A2Z Section"
      >
        <div className="grid max-h-[65dvh] gap-1.5 overflow-y-auto pb-4">
          {sections.map((sec) => {
            const summary = sectionSummaries[sec.id];
            const pct = summary?.percent ?? 0;
            const isActive = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setJumpSheetOpen(false);
                  onJumpToSection(sec);
                }}
                className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                  isActive
                    ? 'border-brand-red bg-month-1-tint/60 font-extrabold text-brand-red-deep dark:bg-rose-950/40 dark:text-rose-200'
                    : 'border-[#1F2430]/12 bg-white hover:bg-black/5 dark:border-white/10 dark:bg-[#141B30]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <MiniProgressRing percent={pct} />
                  <span className="truncate text-sm font-bold text-ink">{sec.title}</span>
                </div>
                <span className="shrink-0 text-xs font-extrabold tabular-nums text-ink-muted">
                  {summary?.problemsDone ?? 0}/{summary?.problemsTotal ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Desktop lg+: Sticky left navigation rail with scrollspy */}
      <aside
        aria-label="A2Z sheet section navigation"
        className="hidden lg:block lg:w-72 lg:shrink-0"
      >
        <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[12px] border border-nb-border bg-nb-paper p-3 notebook-shadow">
          {hasNextUnsolved && onJumpNextUnsolved && (
            <button
              type="button"
              onClick={onJumpNextUnsolved}
              data-testid="a2z-rail-next-unsolved"
              className="mb-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-nb-ink/75 bg-[var(--tint-yellow)] px-3 py-1.5 text-xs font-semibold text-nb-ink transition-colors hover:opacity-90"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Jump to next unsolved</span>
            </button>
          )}
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-nb-ink-2">
              Table of Contents
            </span>
            <span className="font-mono text-[10px] text-nb-ink-2">Done / All</span>
          </div>
          <nav className="space-y-1">
            {sections.map((sec) => {
              const summary = sectionSummaries[sec.id];
              const pct = summary?.percent ?? 0;
              const isActive = activeSectionId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onJumpToSection(sec)}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isActive
                      ? 'bg-month-1-tint font-extrabold text-brand-red-deep dark:bg-rose-950/60 dark:text-rose-200'
                      : 'font-semibold text-ink-muted hover:bg-black/5 hover:text-ink dark:hover:bg-white/10'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MiniProgressRing percent={pct} />
                    <span className="truncate">{sec.title}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {summary?.problemsDone ?? 0}/{summary?.problemsTotal ?? 0}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
});
