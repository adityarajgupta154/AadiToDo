// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LRBLBENRDK
import { useRef, useState } from 'react';
import { m as motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Bell, Flame, Search, Sparkles } from 'lucide-react';
import { Badge, Card, Checkbox, ProgressBar, ProgressRing } from '@/components/ui';
import { useIsMobile } from '@/hooks/useResponsive';
import { useMotion, useScrollProgress } from '@/motion';

interface ScrollDemoSectionProps {
  demoStep?: number; // optional controlled override
  onSelectStep?: (step: number) => void;
}

const DEMO_CAPTIONS = [
  '1. Tick tasks',
  '2. Watch progress',
  '3. Never break your streak',
  '4. Find LeetCode questions by topic',
];

const DEMO_TASKS = [
  'Java: write 5 programs on loops & patterns',
  'DSA: solve 6 starter array problems',
  'Sunday revision & 45-min mock test',
];

const DEMO_QUERY_TEXT = 'Array';

export function ScrollDemoSection({
  demoStep: propDemoStep,
  onSelectStep: propOnSelectStep,
}: ScrollDemoSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const isMobile = useIsMobile();
  const { level } = useMotion();
  const useStickyDemo = !isMobile && !reduced && level === 'full';

  const scrollProg = useScrollProgress(sectionRef);
  const [manualStep, setManualStep] = useState<number | null>(null);
  const [manualTicks, setManualTicks] = useState<Record<number, boolean>>({});

  const scrollDrivenStep = Math.min(3, Math.max(0, Math.floor(scrollProg * 4)));
  const demoStep =
    propDemoStep !== undefined
      ? propDemoStep
      : manualStep ?? (useStickyDemo ? scrollDrivenStep : 0);

  const selectStep = (next: number) => {
    setManualStep(next);
    propOnSelectStep?.(next);
  };

  const isTaskDone = (idx: number) => {
    if (manualTicks[idx] !== undefined) return manualTicks[idx];
    if (demoStep === 0) return idx === 0;
    if (demoStep === 1) return idx <= 1;
    return true;
  };

  const doneCount = DEMO_TASKS.filter((_, idx) => isTaskDone(idx)).length;
  const pct = Math.round((doneCount / DEMO_TASKS.length) * 100);
  const streakNum = demoStep >= 2 ? 7 : 3;
  const heatmapLitCount = demoStep >= 2 ? 18 : demoStep >= 1 ? 9 : 4;
  const typedQuery =
    demoStep >= 3 ? DEMO_QUERY_TEXT : demoStep === 2 ? 'Arr' : 'A';

  const handleNextStep = () => {
    selectStep((demoStep + 1) % DEMO_CAPTIONS.length);
  };

  const innerContent = (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-poster-border bg-month-1-tint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Interactive Product Walkthrough
        </span>
        <h2 className="fluid-h2 mt-2 font-display font-black italic text-ink">
          Built for Daily Consistency, Not Clutter
        </h2>

        {/* Step Caption Pills neatly ABOVE the mock browser frame with spacing */}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {DEMO_CAPTIONS.map((cap, idx) => {
            const active = demoStep === idx;
            return (
              <button
                key={cap}
                type="button"
                onClick={() => selectStep(idx)}
                className={`min-h-[40px] rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[34px] sm:px-3.5 sm:py-1.5 ${
                  active
                    ? 'bg-ribbon-red text-white shadow-sm'
                    : 'border border-poster-border bg-white text-ink-muted hover:text-ink dark:border-white/15 dark:bg-[#19202e]'
                }`}
              >
                {cap}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mock Browser Frame */}
      <Card
        padding="none"
        accent="red"
        radius="lg"
        className="w-full overflow-hidden border-2 border-[#1F2430] bg-white shadow-poster dark:border-amber-400/50 dark:bg-[#151a26]"
      >
        {/* Browser Chrome */}
        <div className="flex items-center justify-between gap-2 border-b border-black/5 bg-poster-pink/70 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 dark:bg-white/5">
          <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E53950]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F5B301]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34A853]" />
          </div>
          <div className="min-w-0 truncate rounded-lg bg-white px-2.5 py-1 text-[10.5px] font-semibold text-ink-muted dark:bg-[#19202e] sm:px-4 sm:text-[11px]">
            aaditodo.vercel.app
          </div>
          <Badge variant="gold" className="shrink-0">
            <span className="xs:hidden">Demo</span>
            <span className="hidden xs:inline">Interactive Preview</span>
          </Badge>
        </div>

        {/* Mock App Grid */}
        <div className="grid gap-3.5 p-3 xs:p-4 sm:gap-4 sm:p-6 lg:grid-cols-12">
          {/* Left: Tasks + Progress Ring */}
          <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-poster-sm border border-poster-border/60 bg-poster-pink/35 p-3 sm:p-4">
              <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <ProgressRing
                  value={pct}
                  size={isMobile ? 64 : 78}
                  strokeWidth={isMobile ? 6 : 7}
                  sublabel={`${doneCount}/3`}
                />
                <div className="min-w-0 flex-1">
                  <Badge variant="red" className="max-w-full truncate">
                    Week 1 · Foundation
                  </Badge>
                  <div className="mt-1 font-display text-sm font-extrabold text-ink">
                    Today&apos;s Checklist (Tap!)
                  </div>
                  <ProgressBar
                    value={pct}
                    variant="month"
                    month={1}
                    size="sm"
                    className="mt-2 w-full max-w-[11rem]"
                  />
                </div>
              </div>
            </div>

            <ul className="space-y-2">
              {DEMO_TASKS.map((label, idx) => (
                <li
                  key={label}
                  className="rounded-xl border border-poster-border/60 bg-month-1-tint/50 px-3 py-2.5 sm:px-3.5"
                >
                  <Checkbox
                    month={1}
                    checked={isTaskDone(idx)}
                    onChange={(checked) =>
                      setManualTicks((prev) => ({ ...prev, [idx]: checked }))
                    }
                    label={label}
                  />
                </li>
              ))}
            </ul>
          </div>

          {/* Right: Streak + Heatmap + Bell + Practice Finder */}
          <div className="space-y-4 lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-poster-sm border border-[#F8DC88] bg-month-2-tint/70 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-ink-muted">Streak</span>
                  <motion.div
                    animate={
                      !reduced && demoStep >= 2
                        ? { scale: [1, 1.25, 1] }
                        : undefined
                    }
                    transition={{ repeat: Infinity, duration: 1.4 }}
                  >
                    <Flame className="h-4 w-4 text-brand-red" aria-hidden="true" />
                  </motion.div>
                </div>
                <div className="mt-1 font-display text-xl font-black tabular-nums text-ink">
                  {streakNum} days
                </div>
              </div>

              <div className="rounded-poster-sm border border-poster-border/70 bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-ink-muted">Reminder</span>
                  <motion.div
                    animate={
                      !reduced && demoStep === 2
                        ? { rotate: [-12, 12, -10, 10, 0] }
                        : undefined
                    }
                    transition={{ duration: 0.6 }}
                  >
                    <Bell className="h-4 w-4 text-brand-red" aria-hidden="true" />
                  </motion.div>
                </div>
                <div className="mt-1 text-xs font-extrabold text-brand-red-deep">
                  {demoStep >= 2 ? 'Keep streak alive!' : '3.5h goal today'}
                </div>
              </div>
            </div>

            {/* Mini Heatmap */}
            <div className="rounded-poster-sm border border-black/5 bg-gray-50/70 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-ink-muted">
                <span>Activity Heatmap</span>
                <span>{heatmapLitCount} active days</span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                {Array.from({ length: 24 }).map((_, idx) => {
                  const lit = idx < heatmapLitCount;
                  return (
                    <span
                      key={idx}
                      className={`h-3 rounded-[3px] transition-colors duration-300 ${
                        lit
                          ? idx % 3 === 0
                            ? 'bg-brand-red-deep'
                            : 'bg-[#E53950]'
                          : 'bg-gray-200'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Mock Practice Finder */}
            <div className="rounded-poster-sm border border-poster-border bg-poster-pink/40 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-poster-border bg-white px-2.5 py-1.5 text-xs font-bold text-ink">
                <Search className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                <span>{typedQuery}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Badge variant="success">#1 Two Sum (Easy)</Badge>
                {demoStep >= 3 && (
                  <>
                    <Badge variant="gold">#53 Max Subarray (Med)</Badge>
                    <Badge variant="danger">#42 Trapping Rain Water (Hard)</Badge>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Step Captions & Tap Controls Below Frame (mobile primary, available on all viewports) */}
      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-poster-border/70 bg-white px-4 py-3 shadow-sm dark:border-white/10 dark:bg-[#151a26] sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
            Step {demoStep + 1} of {DEMO_CAPTIONS.length}
          </span>
          <p className="font-display text-sm font-black text-ink sm:text-base">
            {DEMO_CAPTIONS[demoStep]}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {/* Clickable Step Dots */}
          <div className="flex items-center gap-1" role="tablist" aria-label="Demo steps">
            {DEMO_CAPTIONS.map((cap, idx) => {
              const active = idx === demoStep;
              return (
                <button
                  key={cap}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={cap}
                  onClick={() => selectStep(idx)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
                >
                  <span
                    className={`block h-2.5 rounded-full transition-all duration-200 ${
                      active ? 'w-6 bg-brand-red' : 'w-2.5 bg-poster-border'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-ribbon-red px-4 py-2 text-xs font-bold text-white shadow-sm transition-transform active:scale-95"
          >
            <span>Next step</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  if (!useStickyDemo) {
    return (
      <section
        id="demo"
        data-landing-section="demo"
        className="relative isolate overflow-clip bg-white py-16 md:py-24 dark:bg-[#0F162D]"
      >
        {innerContent}
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="demo"
      data-landing-section="demo"
      className="relative isolate overflow-x-clip bg-white dark:bg-[#0F162D]"
      style={{ minHeight: '240svh' }}
    >
      <div className="sticky top-[74px] flex min-h-[calc(100svh-84px)] items-center py-10">
        {innerContent}
      </div>
    </section>
  );
}
