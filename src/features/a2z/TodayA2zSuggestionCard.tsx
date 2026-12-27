// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VFQFNWXYXG
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, Check, Code2, ExternalLink, Sparkles } from 'lucide-react';
import { Badge, Button, useToast } from '@/components/ui';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import { shouldAutoLogOnA2zTick } from '@/data/a2z/trackerSync';
import { getWeekA2zSummary } from '@/data/a2z/weekMap';
import { useAuth } from '@/features/auth/useAuth';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { syncA2zItemToDsaTracker, toggleA2zItemDone, useA2zSync } from './useA2zStore';

export interface TodayA2zSuggestionCardProps {
  weekId: string;
  onNavigate?: () => void;
}

export function TodayA2zSuggestionCard({ weekId, onNavigate }: TodayA2zSuggestionCardProps) {
  const { user } = useAuth();
  const toast = useToast();
  const { progressBySection, settings } = useA2zSync(0);
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);
  const [ticking, setTicking] = useState(false);

  const summary = useMemo(
    () => getWeekA2zSummary(weekId, A2Z_SHEET, progressBySection, settings, 1),
    [progressBySection, settings, weekId]
  );

  const nextTarget = summary.nextUnsolved[0] ?? null;
  const resolved = nextTarget
    ? resolveA2zItemLinks(nextTarget.item, settings?.linkOverrides?.[nextTarget.item.id])
    : null;

  const handleQuickTick = async () => {
    if (!nextTarget || ticking) return;
    setTicking(true);
    try {
      await toggleA2zItemDone(user?.uid, nextTarget.item, true, toast.error);
      if (
        user?.uid &&
        resolved &&
        shouldAutoLogOnA2zTick(nextTarget.item, resolved, settings?.autoLogMode) === 'always'
      ) {
        await syncA2zItemToDsaTracker({
          uid: user.uid,
          item: nextTarget.item,
          status: 'Solved',
          weekId,
        });
      }
    } finally {
      setTicking(false);
    }
  };

  return (
    <div
      data-testid="today-a2z-suggestion-card"
      className="flex flex-col justify-between gap-2.5 rounded-2xl border-2 border-sky-400/45 bg-sky-50/75 p-3.5 dark:border-sky-400/35 dark:bg-sky-950/35"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <BookMarked className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            <h3 className="font-display text-sm font-extrabold text-ink">DSA from A2Z</h3>
          </div>
          <Badge variant="info">
            {summary.doneProblems}/{summary.totalProblems} ({summary.weeklyQuota}/wk quota)
          </Badge>
        </div>

        {nextTarget && resolved ? (
          <div className="mt-2 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-display text-sm font-extrabold text-ink">
                {nextTarget.item.title}
              </span>
              {nextTarget.item.level && (
                <Badge
                  variant={
                    nextTarget.item.level === 'Basic'
                      ? 'success'
                      : nextTarget.item.level === 'Core'
                        ? 'warning'
                        : 'red'
                  }
                >
                  {nextTarget.item.level}
                </Badge>
              )}
            </div>
            <p className="text-[11px] font-medium text-ink-muted">
              {nextTarget.section.title} · {nextTarget.group.title}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs font-medium text-ink-muted">
            This week&apos;s mapped A2Z problems are complete! Explore ahead on the full sheet.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {nextTarget && resolved && (
          <>
            {resolved.leetcode.showLeetCodeIcon && (
              <a
                href={resolved.leetcode.href}
                target="_blank"
                rel="noopener noreferrer"
                title={resolved.leetcode.label}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-50/70 px-2.5 py-1 text-xs font-bold text-[#92400E] hover:border-amber-500 dark:border-amber-400/35 dark:bg-[#141B30] dark:text-amber-200"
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
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
                resolved.tuf.isExactProblem
                  ? 'border-[#EE4B2B]/35 bg-white text-[#C82D12] dark:border-rose-400/35 dark:bg-[#141B30] dark:text-rose-300'
                  : 'border-dashed border-[#1F2430]/20 bg-white/75 text-ink-muted opacity-75 hover:opacity-100 dark:border-white/15 dark:bg-[#141B30]'
              }`}
            >
              <span>{resolved.tuf.isExactProblem ? 'TUF' : 'Sheet'}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={ticking}
              onClick={() => void handleQuickTick()}
              data-testid="today-a2z-tick-btn"
            >
              <Check className="h-3.5 w-3.5" />
              Done
            </Button>
          </>
        )}

        {summary.quizTopic && (
          <Button
            type="button"
            size="sm"
            variant="gold"
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => {
              onNavigate?.();
              openTopicQuiz({
                language: summary.quizTopic!.language,
                topicId: summary.quizTopic!.topicId,
              });
            }}
            data-testid="today-a2z-quiz-btn"
          >
            Take a quick quiz first
          </Button>
        )}

        <Link
          to={
            nextTarget
              ? `/roadmap/a2z#${nextTarget.section.slug}/${nextTarget.group.slug}`
              : '/roadmap/a2z'
          }
          onClick={() => onNavigate?.()}
        >
          <Button
            type="button"
            size="sm"
            variant="outline"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            A2Z Sheet
          </Button>
        </Link>
      </div>
    </div>
  );
}
