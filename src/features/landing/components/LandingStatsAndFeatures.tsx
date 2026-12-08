import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckSquare,
  ChevronDown,
  Code2,
  Flame,
  FolderKanban,
  CalendarDays,
} from 'lucide-react';
import { FooterBanner } from '@/components/layout/FooterBanner';
import { Button, Card } from '@/components/ui';
import { useIsMobile } from '@/hooks/useResponsive';

const STATS = [
  { target: 24, suffix: '', label: 'Structured Weeks' },
  { target: 6, suffix: '', label: 'Themed Months' },
  { target: 144, suffix: '+', label: 'Concrete Tasks' },
  { target: 120, suffix: '+', label: 'DSA Target Qs' },
  { target: 3, suffix: '', label: 'Flagship AI Projects' },
];

const FEATURES = [
  {
    Icon: CheckSquare,
    accent: 'month1' as const,
    title: 'Progress Tracking',
    desc: 'Tick tasks across Dashboard, Month & Week pages with notes, time spent, reflections, and confetti.',
    detail: 'Swipe between weeks, attach study notes, log minutes, and trigger celebratory confetti.',
  },
  {
    Icon: Code2,
    accent: 'month2' as const,
    title: 'DSA Tracker + Topic Finder',
    desc: '273 curated Easy/Medium/Hard LeetCode problems by topic, Revisit queue & Month target bars.',
    detail: 'Segmented Easy/Medium/Hard tabs on mobile plus a filterable Revisit queue.',
  },
  {
    Icon: Flame,
    accent: 'month3' as const,
    title: 'Streaks & Daily Briefing',
    desc: 'Time-of-day Hinglish briefing on login, overdue alerts & Sunday revision reminders.',
    detail: 'Voice alerts, snooze controls, and smart overdue nudges protect your daily streak.',
  },
  {
    Icon: FolderKanban,
    accent: 'month4' as const,
    title: 'Projects & Milestones',
    desc: 'Track React, FastAPI ML, RAG & AI Agent builds with numbered gold milestones.',
    detail: 'Collapsible checklists for every flagship build plus live deployment and GitHub links.',
  },
  {
    Icon: BarChart3,
    accent: 'month5' as const,
    title: 'Recharts Analytics',
    desc: 'Visualise weekly hours vs target, DSA growth, difficulty split & weak tags.',
    detail: 'Swipeable charts and ranked weak-topic lists sized cleanly for phone screens.',
  },
  {
    Icon: CalendarDays,
    accent: 'month6' as const,
    title: 'Study Log & 24W Heatmap',
    desc: 'Daily study hours paired with your timetable and a 24-week GitHub-style activity grid.',
    detail: 'Quick hour steppers, mood pills, and tap-to-inspect cells on the 24-week heatmap.',
  },
];

export function LandingStatsAndFeatures() {
  const magneticRef = useRef<HTMLDivElement | null>(null);
  const isMobile = useIsMobile();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  const handleMagneticMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobile || window.innerWidth < 768) return;
    if (!window.matchMedia?.('(pointer: fine)').matches) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = magneticRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = `translate3d(${relX * 0.22}px, ${relY * 0.22}px, 0)`;
  };

  const handleMagneticLeave = () => {
    const el = magneticRef.current;
    if (!el) return;
    el.style.transition = 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)';
    el.style.transform = 'translate3d(0, 0, 0)';
  };

  return (
    <>
      {/* Numbers Section: clean 2x2 grid on mobile, 3/5 columns on larger screens */}
      <section data-stats-section className="relative z-30 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map((s, idx) => (
            <Card
              key={s.label}
              accent="red"
              radius="md"
              padding="sm"
              className={`text-center ${idx === 4 ? 'hidden sm:block' : ''}`}
            >
              <div className="font-display text-3xl font-black italic tabular-nums text-brand-red sm:text-4xl">
                <span data-count-target={s.target} data-count-suffix={s.suffix}>
                  {s.target}
                  {s.suffix}
                </span>
              </div>
              <div className="mt-1 text-xs font-bold text-ink-muted">{s.label}</div>
            </Card>
          ))}
        </div>

        <div className="mt-3 flex justify-center sm:hidden">
          <div className="inline-flex items-center gap-2 rounded-full border border-poster-border bg-white px-4 py-1.5 text-xs font-bold text-ink shadow-sm dark:border-white/10 dark:bg-[#151a26]">
            <span className="font-display text-sm font-black italic text-brand-red">3</span>
            <span>Flagship End-to-End AI Projects</span>
          </div>
        </div>
      </section>

      {/* Features Grid: 1-col tap-to-reveal on mobile (no hover tilt), multi-col on sm+ */}
      <section id="features" className="relative z-30 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="mb-7 text-center sm:mb-8">
          <h2 className="fluid-h2 font-display font-black italic text-ink">
            Everything You Need in One Command Center
          </h2>
          <p className="mt-2 text-sm text-ink-muted">
            Offline-first cloud sync keeps your phone and laptop aligned every single day.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {FEATURES.map(({ Icon, accent, title, desc, detail }, idx) => {
            const isExpanded = expandedIdx === idx;
            return (
              <Card
                key={title}
                accent={accent}
                tinted
                hoverable={!isMobile}
                radius="md"
                className="transition-shadow duration-200 md:hover:shadow-lg"
              >
                {isMobile ? (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedIdx((prev) => (prev === idx ? null : idx))}
                    className="w-full text-left focus-visible:outline-none"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-[#19202e]">
                          <Icon className="h-5 w-5 text-brand-red" aria-hidden="true" />
                        </div>
                        <h3 className="font-display text-base font-extrabold text-ink">{title}</h3>
                      </div>
                      <ChevronDown
                        className={`mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-brand-red' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{desc}</p>
                    {isExpanded && (
                      <div className="mt-3 rounded-xl border border-poster-border/60 bg-white/85 px-3 py-2 text-xs font-semibold text-ink dark:border-white/10 dark:bg-white/5">
                        {detail}
                      </div>
                    )}
                  </button>
                ) : (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm dark:bg-[#19202e]">
                      <Icon className="h-5 w-5 text-brand-red" aria-hidden="true" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-extrabold text-ink">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{desc}</p>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Final CTA + Poster Footer Banner (extra pb on mobile so sticky Get Started bar never obscures footer) */}
      <section className="relative z-30 mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8">
        <Card
          accent="red"
          radius="lg"
          className="border-2 border-poster-border bg-white/95 px-5 py-8 text-center shadow-poster sm:px-10 sm:py-10"
        >
          <span className="font-script text-2xl font-bold text-brand-red">
            Ready to Start Day 1?
          </span>
          <h2 className="fluid-h2 mt-1 font-display font-black italic text-ink">
            Launch Your <span className="text-brand-red">AI</span> Engineering Mission
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted">
            Sign in to unlock your seeded 24-week roadmap, today&apos;s Daily Briefing, and live
            progress sync.
          </p>

          <div className="mt-6 flex justify-center">
            <div
              ref={magneticRef}
              onMouseMove={handleMagneticMove}
              onMouseLeave={handleMagneticLeave}
              className="w-full sm:inline-block sm:w-auto"
            >
              <Link to="/login" className="block w-full sm:inline-block sm:w-auto">
                <Button
                  size="lg"
                  variant="primary"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="min-h-[52px] w-full sm:w-auto"
                >
                  Get Started Now
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        <FooterBanner />
      </section>
    </>
  );
}
