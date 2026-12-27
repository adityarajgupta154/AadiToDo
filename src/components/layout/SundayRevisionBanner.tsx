// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WB2AS2CO5A
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck2, RotateCcw, X } from 'lucide-react';
import { Badge, Card, TouchTarget } from '@/components/ui';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';

export function SundayRevisionBanner() {
  const [dismissed, setDismissed] = useState(false);
  const rawPreview = useRoadmapStore((s) => s.previewRevisionBanner);
  const preview = import.meta.env.DEV ? rawPreview : false;
  const { questions } = useLeetCode();
  const { currentWeekIndex, tasksByWeek } = useRoadmapMetrics();

  const isSunday = new Date().getDay() === 0;
  if ((!isSunday && !preview) || dismissed) return null;

  const revisitQuestions = questions.filter(
    (q) => q.status === 'Revisit' || q.status === 'Stuck'
  );
  const prevWeekNum = currentWeekIndex > 1 ? currentWeekIndex - 1 : 1;
  const prevWeekId = `w${prevWeekNum}`;
  const pendingTasks = (tasksByWeek[prevWeekId] ?? []).filter((t) => !t.done);

  return (
    <Card accent="gold" tinted radius="md" className="relative mt-5">
      <TouchTarget
        onClick={() => setDismissed(true)}
        aria-label="Dismiss Sunday revision banner"
        className="absolute right-1.5 top-1.5 text-ink-muted hover:bg-black/5 hover:text-ink"
      >
        <X className="h-4 w-4" />
      </TouchTarget>

      <div className="flex items-start gap-3 pr-10">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-gold text-ink">
          <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 [overflow-wrap:break-word]">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-extrabold text-ink">
              Sunday Revision Day
            </h2>
            <Badge variant="gold">3 hrs · Revision &amp; Mock Test</Badge>
            {preview && !isSunday && <Badge variant="info">Preview Mode</Badge>}
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Lock in retention by clearing Revisit/Stuck problems and finishing Week{' '}
            {prevWeekNum} carryover tasks.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-[#F8DC88] bg-white/85 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-ink">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
              Revisit / Stuck Questions ({revisitQuestions.length})
            </span>
            <Link to="/dsa" className="text-brand-red-deep hover:underline">
              Open Queue →
            </Link>
          </div>
          {revisitQuestions.length === 0 ? (
            <p className="mt-2 text-xs text-ink-muted">
              Zero Revisit/Stuck problems right now! Take a timed 2-question mock test.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-xs">
              {revisitQuestions.slice(0, 4).map((q) => (
                <li key={q.id} className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">
                    {q.number ? `#${q.number} ` : ''}
                    {q.title}
                  </span>
                  <Badge variant={q.status === 'Stuck' ? 'danger' : 'warning'} className="shrink-0">
                    {q.status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-[#F8DC88] bg-white/85 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-ink">
            <span>
              Week {prevWeekNum} Pending Tasks ({pendingTasks.length})
            </span>
            <Link to={`/week/${prevWeekNum}`} className="text-brand-red-deep hover:underline">
              Open W{prevWeekNum} →
            </Link>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="mt-2 text-xs text-ink-muted">
              All Week {prevWeekNum} tasks complete! Great momentum.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-xs">
              {pendingTasks.slice(0, 4).map((t) => (
                <li key={t.id} className="truncate font-medium text-ink">
                  • {t.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
