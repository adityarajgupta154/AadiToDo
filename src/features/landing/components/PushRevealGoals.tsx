// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XLCTQLQWMH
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
      id="why"
      data-landing-section="why"
      className="relative isolate overflow-clip bg-white py-16 md:py-24 dark:bg-[#0F162D]"
    >
      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="text-center">
          <div className="inline-flex items-center rounded-full border border-brand-red/15 bg-[#FCE7EC] px-4 py-1 text-xs font-extrabold text-[#9F1239] shadow-sm dark:border-brand-red/30 dark:bg-brand-red/15 dark:text-[#FF8FA3]">
            Why Choose AI Roadmap?
          </div>

          <h2 className="fluid-h2 mt-3.5 font-display font-black tracking-tight text-ink">
            Your Personal <span className="italic text-[#D7263D]">AI</span> Learning Partner
          </h2>

          <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold tracking-wider text-ink-muted">
            <span className="h-px w-8 bg-brand-red/35" aria-hidden="true" />
            <span>Plan &bull; Learn &bull; Track &bull; Grow</span>
            <span className="h-px w-8 bg-brand-red/35" aria-hidden="true" />
          </div>
        </div>

        {/* 4-Column Feature Cards (1 col mobile, 2 sm, 4 lg; default opacity 1) */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PARTNER_CARDS.map(({ Icon, iconBg, iconColor, title, desc }) => (
            <div
              key={title}
              data-push-card
              className="flex items-start gap-3.5 rounded-2xl border-2 border-poster-border/70 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-transform duration-200 dark:border-white/10 dark:bg-[#151a26] md:hover:-translate-y-1 md:hover:border-brand-red/40"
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
      </div>
    </section>
  );
}
