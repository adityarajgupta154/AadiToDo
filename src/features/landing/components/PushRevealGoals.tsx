import { BarChart2, Brain, ClipboardCheck, Trophy } from 'lucide-react';

const PARTNER_CARDS = [
  {
    Icon: Brain,
    iconBg: 'bg-[#FCE7EC] dark:bg-brand-red/20',
    iconColor: 'text-[#E11D48]',
    title: 'Smart Learning Plan',
    desc: 'Get a personalized 6-month roadmap for AI & DSA.',
  },
  {
    Icon: ClipboardCheck,
    iconBg: 'bg-[#F3E8FF] dark:bg-purple-500/20',
    iconColor: 'text-[#7C3AED]',
    title: 'Track Your Progress',
    desc: 'Stay consistent with weekly tasks & milestones.',
  },
  {
    Icon: BarChart2,
    iconBg: 'bg-[#DCFCE7] dark:bg-emerald-500/20',
    iconColor: 'text-[#16A34A]',
    title: 'Build Real Projects',
    desc: 'Work on industry-ready projects and boost your skills.',
  },
  {
    Icon: Trophy,
    iconBg: 'bg-[#FEF3C7] dark:bg-amber-500/20',
    iconColor: 'text-[#D97706]',
    title: 'Achieve Your Goals',
    desc: 'Get ready for placements, hackathons and more.',
  },
];

export function PushRevealGoals() {
  return (
    <section
      id="goals"
      data-push-section="goals"
      className="relative z-20 mx-auto max-w-6xl px-4 pb-12 pt-4 sm:px-6 sm:pb-14 sm:pt-6"
    >
      {/* Subtle flank dot matrices */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-0 hidden grid-cols-4 gap-2 opacity-30 xl:grid"
      >
        {Array.from({ length: 20 }).map((_, idx) => (
          <span key={idx} className="h-1 w-1 rounded-full bg-brand-red/40 dark:bg-brand-red/25" />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 right-0 hidden grid-cols-4 gap-2 opacity-30 xl:grid"
      >
        {Array.from({ length: 20 }).map((_, idx) => (
          <span key={idx} className="h-1 w-1 rounded-full bg-brand-red/40 dark:bg-brand-red/25" />
        ))}
      </div>

      {/* Centered Header */}
      <div className="text-center">
        <div className="inline-flex items-center rounded-full border border-brand-red/15 bg-[#FCE7EC] px-4 py-1 text-xs font-extrabold text-[#9F1239] shadow-sm dark:border-brand-red/30 dark:bg-brand-red/15 dark:text-[#FF8FA3]">
          Why Choose AI Roadmap?
        </div>

        <h2 className="fluid-h2 mt-3 font-display font-black tracking-tight text-ink">
          Your Personal <span className="italic text-[#D7263D]">AI</span> Learning Partner
        </h2>

        <div className="mt-2.5 flex items-center justify-center gap-3 text-xs font-bold tracking-wider text-ink-muted">
          <span className="h-px w-8 bg-brand-red/35" aria-hidden="true" />
          <span>Plan &bull; Learn &bull; Track &bull; Grow</span>
          <span className="h-px w-8 bg-brand-red/35" aria-hidden="true" />
        </div>
      </div>

      {/* 4-Column Horizontal Feature Cards (lighter push reveal without blur) */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PARTNER_CARDS.map(({ Icon, iconBg, iconColor, title, desc }) => (
          <div
            key={title}
            data-push-card
            className="flex items-start gap-3.5 rounded-2xl border border-poster-border/60 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition-transform duration-200 dark:border-white/10 dark:bg-[#151a26] md:bg-white/95 md:hover:-translate-y-1 md:hover:border-brand-red/35 md:hover:shadow-[0_14px_30px_rgba(215,38,61,0.08)] dark:md:bg-[#151a26]/95"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}
            >
              <Icon className={`h-6 w-6 ${iconColor}`} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-extrabold text-ink sm:text-sm">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted sm:text-xs">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
