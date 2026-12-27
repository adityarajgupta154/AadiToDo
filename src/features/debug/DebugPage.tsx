// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XEFHC3KMHH
import { Link } from 'react-router-dom';
import { AppShell, RibbonBanner } from '@/components/layout';
import { Badge, Card, MONTH_THEMES } from '@/components/ui';
import {
  getTaskCountByMonth,
  getTasksByWeek,
  getWeeksByMonth,
  GOAL_STRIP,
  HEADER_TEXTS,
  IMPORTANT_RULES,
  KEY_PROJECTS,
  LEARNING_RESOURCES,
  SEED_MONTHS,
  SEED_TASKS,
  SEED_WEEKS,
  WEEKLY_TIMETABLE,
} from '@/data/roadmap';
import type { TaskType } from '@/types';

const TYPE_VARIANT: Record<TaskType, 'info' | 'warning' | 'gold' | 'success'> = {
  study: 'info',
  practice: 'warning',
  build: 'gold',
  revise: 'success',
};

export function DebugPage() {
  const totalMinutes = SEED_TASKS.reduce((sum, t) => sum + t.estMinutes, 0);
  const totalHours = Math.round(totalMinutes / 60);

  return (
    <AppShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="gold">Dev Route</Badge>
          <Link
            to="/styleguide"
            className="rounded-full border border-poster-border bg-white px-3 py-1 font-bold text-ink hover:bg-month-1-tint hover:text-brand-red-deep"
          >
            /styleguide
          </Link>
          <Link
            to="/debug"
            className="rounded-full bg-ribbon-red px-3 py-1 font-bold text-white"
          >
            /debug
          </Link>
          <Link
            to="/"
            className="rounded-full border border-poster-border bg-white px-3 py-1 font-bold text-ink hover:bg-month-1-tint hover:text-brand-red-deep"
          >
            Dashboard
          </Link>
        </div>
      </div>

      <div className="mb-6">
        <RibbonBanner title="Seed Data Debug View — 6 Months · 24 Weeks" />
      </div>

      {/* Top Summary */}
      <Card accent="red" radius="md" className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-extrabold text-ink">
              Roadmap Seed Data Verification
            </h1>
            <p className="text-xs text-ink-muted">
              Temporary /debug route printing all typed months, weeks, tasks, and static blocks from{' '}
              <code>src/data/roadmap.ts</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="red">{SEED_MONTHS.length} Months</Badge>
            <Badge variant="info">{SEED_WEEKS.length} Weeks</Badge>
            <Badge variant="success">{SEED_TASKS.length} Tasks</Badge>
            <Badge variant="gold">~{totalHours} Est. Hours</Badge>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {SEED_MONTHS.map((m) => (
            <div
              key={m.month}
              className={`rounded-xl border px-3 py-2 text-xs ${MONTH_THEMES[m.month].tintClass} ${MONTH_THEMES[m.month].borderClass}`}
            >
              <div className="font-bold text-ink">
                {m.emoji} {m.title}
              </div>
              <div className="mt-0.5 font-semibold tabular-nums text-ink-muted">
                {getTaskCountByMonth(m.month)} tasks • {m.weeksRange}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Months -> Weeks -> Tasks */}
      <div className="space-y-6">
        {SEED_MONTHS.map((m) => {
          const mt = MONTH_THEMES[m.month];
          const weeks = getWeeksByMonth(m.month);
          const monthTaskCount = getTaskCountByMonth(m.month);

          return (
            <Card key={m.month} padding="none" accent={`month${m.month}`} className="overflow-hidden">
              <div className={`${mt.gradientClass} flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 ${mt.headerTextClass}`}>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl" aria-hidden="true">
                    {m.emoji}
                  </span>
                  <div>
                    <h2 className="font-display text-base font-extrabold">
                      {m.title}: {m.theme} ({m.weeksRange})
                    </h2>
                    <p className="text-xs opacity-90">
                      Colour: {m.colourName} · Target: {m.targetText}
                    </p>
                  </div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${mt.pillBgClass}`}>
                  {weeks.length} Weeks · {monthTaskCount} Tasks
                </span>
              </div>

              <div className="grid gap-4 p-5 md:grid-cols-2">
                {weeks.map((week) => {
                  const tasks = getTasksByWeek(week.id);
                  const weekMinutes = tasks.reduce((acc, t) => acc + t.estMinutes, 0);

                  return (
                    <div
                      key={week.id}
                      className={`rounded-poster-sm border p-4 ${mt.tintClass} ${mt.borderClass}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                            {week.id.toUpperCase()} · {tasks.length} tasks · {Math.round(weekMinutes / 60 * 10) / 10} hrs
                          </div>
                          <h3 className="font-display text-sm font-extrabold text-ink">
                            {week.title}
                          </h3>
                        </div>
                        {week.dsaTargetCount && (
                          <Badge month={m.month}>DSA: {week.dsaTargetCount} Qs</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">{week.summary}</p>

                      <ul className="mt-3 space-y-1.5">
                        {tasks.map((task) => (
                          <li
                            key={task.id}
                            className="flex items-start justify-between gap-2 rounded-lg bg-white/85 px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="mr-1.5 font-mono text-[10px] text-ink-muted">
                                [{task.id}]
                              </span>
                              <span className="font-medium text-ink">{task.title}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <Badge variant={TYPE_VARIANT[task.type]}>{task.type}</Badge>
                              <span className="w-11 text-right font-semibold tabular-nums text-ink-muted">
                                {task.estMinutes}m
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Static Content Blocks (PRD 5.1 & 5.2) */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card accent="red">
          <h3 className="font-display text-base font-extrabold text-ink">
            Weekly Timetable ({WEEKLY_TIMETABLE.length} Days)
          </h3>
          <ul className="mt-3 space-y-1.5 text-xs">
            {WEEKLY_TIMETABLE.map((t) => (
              <li key={t.day} className="flex items-center justify-between rounded-lg bg-poster-pink/60 px-3 py-1.5">
                <span className="font-semibold text-ink">
                  {t.shortDay} — {t.focus}
                </span>
                <span className="font-bold tabular-nums text-brand-red-deep">{t.hours} hrs</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-5 font-display text-base font-extrabold text-ink">Important Rules</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-ink">
            {IMPORTANT_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </Card>

        <Card accent="red">
          <h3 className="font-display text-base font-extrabold text-ink">
            Key Projects ({KEY_PROJECTS.length})
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {KEY_PROJECTS.map((p) => (
              <li key={p.id} className="rounded-xl border border-[#F8DC88] bg-month-2-tint/60 p-2.5">
                <div className="font-bold text-ink">
                  #{p.order} {p.name} (Month {p.month})
                </div>
                <div className="mt-0.5 text-ink-muted">{p.techUsed.join(' · ')}</div>
              </li>
            ))}
          </ul>

          <h3 className="mt-5 font-display text-base font-extrabold text-ink">
            Goal Strip &amp; Header Texts
          </h3>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {GOAL_STRIP.map((g) => (
              <div key={g.id} className="rounded-lg bg-gray-50 p-2">
                <div className="font-bold text-ink">{g.label}</div>
                <div className="text-ink-muted">{g.primary}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Header: <strong>{HEADER_TEXTS.titlePrefix} {HEADER_TEXTS.titleRest}</strong> ·{' '}
            {LEARNING_RESOURCES.length} Learning Resources seeded.
          </p>
        </Card>
      </div>
    </AppShell>
  );
}
