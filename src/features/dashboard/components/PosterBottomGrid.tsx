// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6R2CIQUSEK
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ExternalLink,
  Lightbulb,
} from 'lucide-react';
import { Card, ProgressBar, RevealSection, type MonthNumber } from '@/components/ui';
import { IMPORTANT_RULES, WEEKLY_TIMETABLE } from '@/data/roadmapMeta';
import { useProjects, useResources } from '@/hooks/useRoadmapData';
import type { SeedProject, SeedResource } from '@/types';
import { computeProjectProgress } from '@/utils/progress';

const CATEGORY_COLORS: Record<string, string> = {
  'Java + DSA': 'text-[#5B21B6]',
  'Web Dev': 'text-[#15803D]',
  'Python + ML': 'text-[#1D4ED8]',
  'Generative AI': 'text-[#7C3AED]',
  DevOps: 'text-[#BE185D]',
  'System Design': 'text-brand-red-deep',
};

const CATEGORY_ORDER = [
  'Java + DSA',
  'Web Dev',
  'Python + ML',
  'Generative AI',
  'DevOps',
  'System Design',
];

function AccordionCardHeader({
  title,
  icon,
  open,
  onToggle,
  rightLink,
}: {
  title: string;
  icon: ReactNode;
  open: boolean;
  onToggle: () => void;
  rightLink?: { to: string; label: string };
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-2 dark:border-white/10">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 text-left md:pointer-events-none md:min-h-0"
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon}
          <h3 className="truncate font-display text-sm font-extrabold text-ink">{title}</h3>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 md:hidden ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {rightLink && (
        <Link
          to={rightLink.to}
          className="inline-flex min-h-[36px] shrink-0 items-center px-1.5 text-xs font-bold text-brand-red hover:underline md:min-h-0 md:text-[11px]"
        >
          {rightLink.label}
        </Link>
      )}
    </div>
  );
}

export function PosterBottomGrid() {
  const { projects } = useProjects();
  const { resources } = useResources();
  const [fallbackSeed, setFallbackSeed] = useState<{
    projects: SeedProject[];
    resources: SeedResource[];
  } | null>(null);

  useEffect(() => {
    if ((projects.length > 0 && resources.length > 0) || fallbackSeed !== null) return;
    let cancelled = false;
    void import('@/data/roadmap').then((mod) => {
      if (!cancelled) {
        setFallbackSeed({ projects: mod.KEY_PROJECTS, resources: mod.LEARNING_RESOURCES });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fallbackSeed, projects.length, resources.length]);

  // Collapsed by default on mobile except Weekly Timetable (Today's focus)
  const [openCards, setOpenCards] = useState({
    timetable: true,
    projects: false,
    resources: false,
    rules: false,
  });

  const toggleCard = (key: keyof typeof openCards) => {
    setOpenCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const todayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];

  const projectItems =
    projects.length > 0
      ? projects.slice(0, 3).map((p, idx) => ({
          id: p.id,
          order: idx + 1,
          name: p.name,
          month: p.month,
          prog: computeProjectProgress(p),
          status: p.status,
        }))
      : (fallbackSeed?.projects ?? []).map((p) => ({
          id: p.id,
          order: p.order,
          name: p.name,
          month: p.month,
          prog: { done: 0, total: p.defaultMilestones.length, percent: 0 },
          status: 'Not Started' as const,
        }));

  const resourceSource = resources.length > 0 ? resources : (fallbackSeed?.resources ?? []);
  const groupedResources = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    items: resourceSource.filter((r) => r.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <RevealSection>
      <section
        aria-label="Timetable, projects, resources, and rules"
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
      >
        {/* 1. Weekly Study Timetable (expanded by default) */}
        <Card accent="red" radius="md" padding="sm" className="flex flex-col justify-between">
          <div>
            <AccordionCardHeader
              title="Weekly Study Timetable"
              icon={<CalendarDays className="h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />}
              open={openCards.timetable}
              onToggle={() => toggleCard('timetable')}
            />

            <div className={`${openCards.timetable ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {WEEKLY_TIMETABLE.map((row) => {
                    const isToday = row.shortDay === todayShort;
                    const barValue = Math.round((row.hours / 4) * 100);
                    return (
                      <tr
                        key={row.day}
                        className={
                          isToday ? 'rounded-lg bg-month-2-tint/85 font-semibold' : ''
                        }
                      >
                        <td className="py-1.5 pl-1.5 pr-2 text-ink">
                          <strong className="font-bold">{row.shortDay}</strong> – {row.focus}
                        </td>
                        <td className="whitespace-nowrap py-1.5 pr-2 text-right font-medium tabular-nums text-ink-muted">
                          ~{row.hours}h
                        </td>
                        <td className="w-16 py-1.5 pr-1.5 sm:w-20">
                          <ProgressBar value={barValue} variant="timetable" size="sm" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        {/* 2. Key Projects to Build */}
        <Card accent="red" radius="md" padding="sm" className="flex flex-col justify-between">
          <div>
            <AccordionCardHeader
              title="Key Projects to Build"
              icon={<CheckSquare className="h-5 w-5 shrink-0 text-[#34A853]" aria-hidden="true" />}
              open={openCards.projects}
              onToggle={() => toggleCard('projects')}
              rightLink={{ to: '/projects', label: 'Open' }}
            />

            <div className={`${openCards.projects ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
              <ol className="space-y-3">
                {projectItems.map((proj) => (
                  <li key={proj.id} className="space-y-1.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-gold font-display text-xs font-extrabold text-ink shadow-sm">
                        {proj.order}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          to="/projects"
                          className="block truncate text-xs font-bold leading-snug text-ink hover:text-brand-red-deep"
                        >
                          {proj.name}
                        </Link>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] font-medium text-ink-muted">
                          <span>{proj.status}</span>
                          <span className="tabular-nums">
                            {proj.prog.done}/{proj.prog.total} ({proj.prog.percent}%)
                          </span>
                        </div>
                      </div>
                    </div>
                    <ProgressBar
                      value={proj.prog.percent}
                      variant="month"
                      month={proj.month as MonthNumber}
                      size="sm"
                    />
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Card>

        {/* 3. Learning Resources */}
        <Card accent="red" radius="md" padding="sm" className="flex flex-col justify-between">
          <div>
            <AccordionCardHeader
              title="Learning Resources"
              icon={<BookOpen className="h-5 w-5 shrink-0 text-[#3B82F6]" aria-hidden="true" />}
              open={openCards.resources}
              onToggle={() => toggleCard('resources')}
              rightLink={{ to: '/resources', label: 'All' }}
            />

            <div className={`${openCards.resources ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
              <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
                {groupedResources.map((group) => (
                  <div key={group.category} className="rounded-lg bg-poster-pink/45 p-2">
                    <div
                      className={`text-[11px] font-extrabold ${
                        CATEGORY_COLORS[group.category] ?? 'text-ink'
                      }`}
                    >
                      {group.category}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] leading-tight text-ink-muted">
                      {group.items.map((item, idx) => (
                        <a
                          key={item.id}
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 hover:text-ink hover:underline"
                        >
                          <span>{item.title}</span>
                          {idx < group.items.length - 1 && <span>,</span>}
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* 4. Important Rules */}
        <Card accent="red" radius="md" padding="sm" className="flex flex-col justify-between">
          <div>
            <AccordionCardHeader
              title="Important Rules"
              icon={<Lightbulb className="h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />}
              open={openCards.rules}
              onToggle={() => toggleCard('rules')}
            />

            <div className={`${openCards.rules ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
              <ol className="space-y-2 text-xs font-semibold text-ink">
                {IMPORTANT_RULES.map((rule, idx) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span className="tabular-nums font-extrabold text-brand-red-deep">
                      {idx + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ol>

              <Link
                to="/resources"
                className="mt-4 inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-ink-muted hover:text-brand-red md:min-h-0 md:text-[11px]"
              >
                <span>Manage resources &amp; rules</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Card>
      </section>
    </RevealSection>
  );
}
