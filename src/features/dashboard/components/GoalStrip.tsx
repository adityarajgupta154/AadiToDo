// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ODLOU4A4DJ
import { Cpu, Rocket, Target, Trophy } from 'lucide-react';
import { RevealSection } from '@/components/ui';
import { GOAL_STRIP } from '@/data/roadmapMeta';
import type { GoalStripItem } from '@/types';

const ICON_CONFIG: Record<
  GoalStripItem['id'],
  { Icon: typeof Target; wrapClass: string; iconClass: string }
> = {
  goal: {
    Icon: Target,
    wrapClass: 'bg-month-1-tint border border-poster-border',
    iconClass: 'text-brand-red',
  },
  direction: {
    Icon: Rocket,
    wrapClass: 'bg-month-3-tint border border-[#B3D1FF]',
    iconClass: 'text-[#3B82F6]',
  },
  stack: {
    Icon: Cpu,
    wrapClass: 'bg-gray-100 border border-gray-200',
    iconClass: 'text-ink',
  },
  vision: {
    Icon: Trophy,
    wrapClass: 'bg-month-2-tint border border-[#F8DC88]',
    iconClass: 'text-[#D97706]',
  },
};

export function GoalStrip() {
  return (
    <RevealSection>
      <section aria-label="Career goals and stack" className="mt-3">
        {/* Mobile (< sm): compact horizontal snap-scroll strip with peeking next card */}
        <div className="no-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:hidden">
          {GOAL_STRIP.map((item) => {
            const { Icon, wrapClass, iconClass } = ICON_CONFIG[item.id];
            return (
              <div
                key={item.id}
                className="flex w-[76vw] max-w-[270px] shrink-0 snap-start items-center gap-3 rounded-[11px] border border-nb-border bg-nb-paper px-3.5 py-3"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${wrapClass}`}
                >
                  <Icon className={`h-5 w-5 ${iconClass}`} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-nb-ink">{item.label}</div>
                  <div className="truncate text-xs font-semibold text-nb-ink/90">{item.primary}</div>
                  {item.secondary && (
                    <div className="truncate text-[11px] leading-tight text-nb-ink-2">
                      {item.secondary}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Tablet (2x2 on sm-md) & Desktop (4 cols on lg+) */}
        <div className="hidden rounded-[12px] border border-nb-border bg-nb-paper sm:block">
          <div className="grid sm:grid-cols-2 sm:divide-y sm:divide-black/5 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:divide-black/10 dark:divide-white/10">
            {GOAL_STRIP.map((item) => {
              const { Icon, wrapClass, iconClass } = ICON_CONFIG[item.id];
              return (
                <div key={item.id} className="flex items-center gap-3 px-4 py-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${wrapClass}`}
                  >
                    <Icon className={`h-5 w-5 ${iconClass}`} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-ink">{item.label}</div>
                    <div className="text-xs font-semibold leading-snug text-ink/90">
                      {item.primary}
                    </div>
                    {item.secondary && (
                      <div className="text-[11px] leading-tight text-ink-muted">
                        {item.secondary}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </RevealSection>
  );
}
