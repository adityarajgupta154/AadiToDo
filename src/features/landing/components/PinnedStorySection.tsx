// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OY2O2NHXJ3
import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { MONTH_THEMES } from '@/components/ui';
import { AA_LANDING_MONTH_HEX } from './aaMonthColors';
import { useIsMobile } from '@/hooks/useResponsive';
import { useMotion, useScrollProgress } from '@/motion';

const STORY_PILLARS = [
  {
    step: '01',
    word: 'Learn',
    month: 1 as const,
    range: 'Months 1–2 · Weeks 1–8',
    tagline: 'Master Core CS, Java, DSA & Full-Stack Foundations',
    desc: 'Build daily momentum across Java OOP, Data Structures & Algorithms, Python, and modern React interfaces without losing direction.',
    bullets: [
      'Java OOP & 120+ structured LeetCode patterns',
      'React TypeScript component engineering & Python scripting',
      'Weekly progress targets with automatic overdue tracking',
    ],
  },
  {
    step: '02',
    word: 'Build',
    month: 3 as const,
    range: 'Months 3–4 · Weeks 9–16',
    tagline: 'Ship Real ML Pipelines, APIs & Full-Stack Apps',
    desc: 'Turn theory into deployed software with FastAPI services, scikit-learn models, SQLite/Postgres persistence, and clean system tests.',
    bullets: [
      'End-to-end ML workflows from feature engineering to APIs',
      'Milestone-driven project boards with live demo & GitHub links',
      'Time-spent logging paired with your weekday timetable',
    ],
  },
  {
    step: '03',
    word: 'Innovate',
    month: 5 as const,
    range: 'Month 5 · Weeks 17–20',
    tagline: 'Architect RAG Systems & Agentic AI Workflows',
    desc: 'Move beyond notebooks into production LLM evaluation, vector retrieval, tool-calling agents, and streaming observability.',
    bullets: [
      'RAG Document Assistant with chunking, citations & eval metrics',
      'Multi-step Agent workflows with structured guardrails',
      'Dockerized cloud deployments ready for portfolio review',
    ],
  },
  {
    step: '04',
    word: 'Get Placed',
    month: 6 as const,
    range: 'Month 6 · Weeks 21–24',
    tagline: 'Polish Portfolio, System Design & Interviews',
    desc: 'Close weak DSA topics via spaced repetition, sharpen system design narratives, and showcase consistent verifiable output.',
    bullets: [
      'Spaced repetition flashcard deck for Stuck & Revisit problems',
      'Weekly Wrap-Up stories + downloadable PNG progress cards',
      'Mock interview drills synced to your 24-week mission streak',
    ],
  },
];

export function PinnedStorySection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { level, reduced } = useMotion();
  const isMobile = useIsMobile();
  const [manualIdx, setManualIdx] = useState<number | null>(null);

  const isInteractiveSticky = !isMobile && !reduced && level === 'full';
  const progress = useScrollProgress(sectionRef);
  const scrollIdx = Math.min(
    STORY_PILLARS.length - 1,
    Math.max(0, Math.floor(progress * STORY_PILLARS.length))
  );
  const activeIdx = manualIdx ?? scrollIdx;
  const active = STORY_PILLARS[activeIdx] ?? STORY_PILLARS[0];
  const mt = MONTH_THEMES[active.month];
  const aaColor = AA_LANDING_MONTH_HEX[active.month];

  if (!isInteractiveSticky) {
    return (
      <section
        id="pillars"
        data-landing-section="pillars"
        className="relative isolate overflow-clip bg-[#FDF5F7] py-16 md:py-24 dark:bg-[#0B1020]"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <span className="inline-block rounded-full border border-poster-border bg-month-1-tint px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep">
              How It Compound-Grows
            </span>
            <h2 className="fluid-h2 mt-3 font-display font-black italic text-ink">
              Learn &bull; Build &bull; Innovate &bull; Get Placed
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {STORY_PILLARS.map((p) => {
              const aaPillarColor = AA_LANDING_MONTH_HEX[p.month];
              return (
                <article
                  key={p.word}
                  className="rounded-poster border-2 border-[#1F2430]/15 bg-white p-6 shadow-poster dark:border-white/15 dark:bg-[#141B30]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-0.5 text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: aaPillarColor }}
                    >
                      {p.step} · {p.range}
                    </span>
                  </div>
                  <h3
                    className="mt-3 font-display text-2xl font-black italic"
                    style={{ color: aaPillarColor }}
                  >
                    {p.word}
                  </h3>
                  <p className="mt-1 text-sm font-bold text-ink">{p.tagline}</p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{p.desc}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="pillars"
      data-landing-section="pillars"
      className="relative isolate overflow-x-clip bg-[#FDF5F7] dark:bg-[#0B1020]"
      style={{ minHeight: '320svh' }}
    >
      <div className="sticky top-[72px] mx-auto flex h-[calc(100svh-84px)] max-w-[1200px] items-center px-6 py-8 lg:px-8">
        <div className="grid w-full grid-cols-12 items-center gap-10">
          {/* Left: Step selectors + Single Active Giant Word */}
          <div className="col-span-5 min-w-0">
            <span className="inline-block rounded-full border border-poster-border bg-white px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red-deep dark:border-white/15 dark:bg-[#141B30]">
              Step {active.step} · Four-Stage Growth Loop
            </span>

            <h2
              data-pinned-word-active
              className="mt-5 font-display font-black italic leading-[1.28] tracking-tight transition-colors duration-200"
              style={{
                fontSize: 'clamp(2.75rem, 5vw, 4.5rem)',
                color: aaColor,
              }}
            >
              {active.word}
            </h2>

            <p className="mt-5 text-base font-extrabold text-ink">{active.tagline}</p>

            {/* Step jump pills */}
            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Growth stages">
              {STORY_PILLARS.map((p, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={p.word}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setManualIdx(idx)}
                    onMouseEnter={() => setManualIdx(idx)}
                    onMouseLeave={() => setManualIdx(null)}
                    className={`min-h-[40px] rounded-xl border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                      isActive
                        ? 'border-[#1F2430] bg-ribbon-red text-white shadow-[0_3px_0_#1F2430] dark:border-amber-300'
                        : 'border-poster-border bg-white text-ink-muted hover:text-ink dark:border-white/15 dark:bg-[#141B30]'
                    }`}
                  >
                    {p.step}. {p.word}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Solid opaque detail card sitting beside heading with clean gap */}
          <div className="col-span-7 min-w-0">
            <div className="rounded-[28px] border-2 border-[#1F2430] bg-white p-8 shadow-[0_14px_34px_rgba(31,36,48,0.12)] dark:border-amber-400/50 dark:bg-[#141B30]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-4 dark:border-white/10">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold text-white"
                  style={{ backgroundColor: aaColor }}
                >
                  {active.range}
                </span>
                <a
                  href="#roadmap"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-red hover:underline"
                >
                  Inspect 6-Month Plan <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>

              <p className="mt-5 text-base leading-relaxed text-ink-muted">{active.desc}</p>

              <ul className="mt-6 space-y-3">
                {active.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-3 text-sm font-bold text-ink">
                    <span
                      aria-hidden="true"
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: mt.accentHex }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
