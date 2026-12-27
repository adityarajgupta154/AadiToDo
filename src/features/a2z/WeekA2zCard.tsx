// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6OCZ52ZPWC
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, Check, Code2, ExternalLink, Sparkles } from 'lucide-react';
import { Badge, Button, Card, ProgressBar, useToast } from '@/components/ui';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import { shouldAutoLogOnA2zTick } from '@/data/a2z/trackerSync';
import { getWeekA2zSummary } from '@/data/a2z/weekMap';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { syncA2zItemToDsaTracker, toggleA2zItemDone, useA2zSync } from './useA2zStore';

export interface WeekA2zCardProps {
  weekId: string;
}

export function WeekA2zCard({ weekId }: WeekA2zCardProps) {
  const { user } = useAuth();
  const toast = useToast();
  const { progressBySection, settings } = useA2zSync(0);
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);
  const [tickingId, setTickingId] = useState<string | null>(null);

  const summary = useMemo(
    () => getWeekA2zSummary(weekId, A2Z_SHEET, progressBySection, settings, 3),
    [progressBySection, settings, weekId]
  );

  const handleTick = async (itemIndex: number) => {
    const entry = summary.nextUnsolved[itemIndex];
    if (!entry) return;
    const { item } = entry;
    setTickingId(item.id);
    try {
      await toggleA2zItemDone(user?.uid, item, true, toast.error);
      const resolved = resolveA2zItemLinks(item, settings?.linkOverrides?.[item.id]);
      if (user?.uid && shouldAutoLogOnA2zTick(item, resolved, settings?.autoLogMode) === 'always') {
        await syncA2zItemToDsaTracker({
          uid: user.uid,
          item,
          status: 'Solved',
          weekId,
        });
      }
    } finally {
      setTickingId(null);
    }
  };

  return (
    <Card accent="month3" radius="md" data-testid="week-a2z-card">
      <div className="flex flex-col gap-3 border-b border-black/5 pb-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookMarked className="h-5 w-5 shrink-0 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            <h2 className="font-display text-base font-extrabold text-ink">
              A2Z This Week ({weekId.toUpperCase()})
            </h2>
            <Badge variant="info">{summary.weeklyQuota} problems quota</Badge>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {summary.label} · {summary.doneProblems}/{summary.totalProblems} solved ({summary.percent}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary.quizTopic && (
            <Button
              type="button"
              size="sm"
              variant="gold"
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={() =>
                openTopicQuiz({
                  language: summary.quizTopic!.language,
                  topicId: summary.quizTopic!.topicId,
                })
              }
            >
              Quick Quiz: {summary.quizTopic.label}
            </Button>
          )}
          <Link to="/roadmap/a2z">
            <Button
              type="button"
              size="sm"
              variant="outline"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Full A2Z Sheet
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-3">
        <ProgressBar
          value={summary.doneProblems}
          max={Math.max(1, summary.totalProblems)}
          variant="poster"
          label="Mapped A2Z Group Progress"
          showLabel
        />
      </div>

      {summary.groups.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {summary.groups.map(({ section, group, done, total }) => (
            <Link
              key={group.id}
              to={`/roadmap/a2z#${section.slug}/${group.slug}`}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-50/75 px-3 py-1 text-[11px] font-extrabold text-sky-900 transition-colors hover:bg-sky-100 dark:border-sky-400/30 dark:bg-sky-950/50 dark:text-sky-200"
            >
              <span>{group.title}</span>
              <span className="tabular-nums opacity-75">
                {done}/{total}
              </span>
            </Link>
          ))}
        </div>
      )}

      {summary.nextUnsolved.length === 0 ? (
        <p className="mt-3 rounded-xl border border-emerald-400/40 bg-emerald-50/60 px-3 py-2.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          All mapped A2Z problems for {weekId.toUpperCase()} are completed! Open the full sheet to jump ahead.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            Next 3 Unsolved Problems
          </p>
          <ul className="space-y-2">
            {summary.nextUnsolved.map(({ item, group }, idx) => {
              const resolved = resolveA2zItemLinks(item, settings?.linkOverrides?.[item.id]);
              return (
                <li
                  key={item.id}
                  data-testid={`week-a2z-item-${item.id}`}
                  className="flex flex-col gap-2 rounded-xl border border-[#1F2430]/12 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#141B30]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold text-ink">{item.title}</span>
                      {item.level && (
                        <Badge
                          variant={
                            item.level === 'Basic'
                              ? 'success'
                              : item.level === 'Core'
                                ? 'warning'
                                : 'red'
                          }
                        >
                          {item.level}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-ink-muted">{group.title}</p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {resolved.leetcode.showLeetCodeIcon && (
                      <a
                        href={resolved.leetcode.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-50/70 px-2.5 py-1 text-xs font-bold text-[#92400E] hover:border-amber-500 hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-950/50 dark:text-amber-200"
                        title={resolved.leetcode.label}
                      >
                        <Code2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                        <span>LeetCode</span>
                      </a>
                    )}
                    <a
                      href={resolved.tuf.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={resolved.tuf.label}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
                        resolved.tuf.isExactProblem
                          ? 'border-[#EE4B2B]/35 bg-[#FFF5F2] text-[#C82D12] hover:bg-month-1-tint/60 dark:border-rose-400/35 dark:bg-[#182036] dark:text-rose-300'
                          : 'border-dashed border-[#1F2430]/20 bg-white/75 text-ink-muted opacity-75 hover:opacity-100 dark:border-white/15 dark:bg-[#182036]'
                      }`}
                    >
                      <span>{resolved.tuf.isExactProblem ? 'TUF' : 'Sheet'}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={tickingId === item.id}
                      onClick={() => void handleTick(idx)}
                      data-testid={`week-a2z-tick-${item.id}`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Tick
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
