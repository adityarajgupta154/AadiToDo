import { memo, useMemo } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, Sparkles, Trophy } from 'lucide-react';
import { Badge, Card, Mascot, ProgressBar } from '@/components/ui';
import { TUF_CANONICAL_SHEET_URL } from '@/data/a2z/links';
import { computeSectionProgress } from '@/data/a2z/progress';
import type { A2zGroup, A2zItem, A2zSection } from '@/data/a2z/types';
import type { LeetCodeQuestionDoc } from '@/types';
import { A2zRow } from './A2zRow';
import { useA2zStore } from './a2zProgressStore';

export interface A2zSectionCardProps {
  section: A2zSection;
  collapsedSet: Set<string>;
  compact: boolean;
  matchedByItemId: Map<string, LeetCodeQuestionDoc>;
  registerSectionRef?: (sectionId: string, el: HTMLElement | null) => void;
  onToggleGroup: (group: A2zGroup, section: A2zSection) => void;
  onToggleDone: (item: A2zItem, nextDone: boolean) => void;
  onToggleBookmark: (item: A2zItem) => void;
  onOpenNote: (item: A2zItem) => void;
  onOpenEditLinks: (item: A2zItem) => void;
  onLogDsa: (item: A2zItem, statusOverride?: 'Solved' | 'Stuck') => void;
  onQuickSyncFromTracker: (item: A2zItem, question: LeetCodeQuestionDoc) => void;
  onResetItem: (item: A2zItem) => void;
  onOpenLink: (item: A2zItem) => void;
}

/**
 * Memoized A2Z section card subscribed strictly to its own `progressBySection[section.id]`.
 * Only expanded groups mount their `<A2zRow />` lists (CSS transitionless mount for 4x CPU responsiveness).
 */
export const A2zSectionCard = memo(function A2zSectionCard({
  section,
  collapsedSet,
  compact,
  matchedByItemId,
  registerSectionRef,
  onToggleGroup,
  onToggleDone,
  onToggleBookmark,
  onOpenNote,
  onOpenEditLinks,
  onLogDsa,
  onQuickSyncFromTracker,
  onResetItem,
  onOpenLink,
}: A2zSectionCardProps) {
  const secDoc = useA2zStore((s) => s.progressBySection[section.id]);

  const secSummary = useMemo(
    () => computeSectionProgress(section, secDoc),
    [section, secDoc]
  );

  const isComplete =
    secSummary.problemsTotal > 0 && secSummary.problemsDone === secSummary.problemsTotal;

  return (
    <section
      id={`a2z-sec-${section.id}`}
      data-a2z-section-id={section.id}
      ref={(el) => registerSectionRef?.(section.id, el)}
      className="scroll-mt-32"
    >
      <Card
        accent={isComplete ? 'month5' : 'red'}
        radius="md"
        data-testid={`a2z-section-card-${section.slug}`}
      >
        {/* Section Header */}
        <div className="flex flex-col gap-3 border-b border-black/10 pb-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {isComplete && <Mascot mood="cheering" size="sm" />}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold text-ink sm:text-xl">
                  {section.orderIndex}. {section.title}
                </h2>
                {isComplete && (
                  <Badge variant="success">
                    <Sparkles className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Section Complete!
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink-muted">
                {secSummary.problemsDone} / {secSummary.problemsTotal} problems
                {secSummary.lecturesTotal > 0 &&
                  ` · ${secSummary.lecturesDone}/${secSummary.lecturesTotal} theory`}
                {secSummary.bookmarkedCount > 0 &&
                  ` · ${secSummary.bookmarkedCount} bookmarked`}
              </p>
            </div>
          </div>

          <div className="w-full sm:w-52">
            <ProgressBar
              value={secSummary.problemsDone}
              max={secSummary.problemsTotal}
              variant="month"
              month={isComplete ? 5 : 1}
              showLabel
            />
          </div>
        </div>

        {/* Groups inside Section */}
        <div className="mt-4 space-y-3">
          {section.groups.map((group) => {
            const grpSummary = secSummary.groups.find((g) => g.groupId === group.id);
            const isCollapsed = collapsedSet.has(group.id);

            return (
              <div
                key={group.id}
                id={`a2z-group-${group.id}`}
                className="scroll-mt-32 overflow-hidden rounded-2xl border border-[#1F2430]/15 bg-black/[0.015] dark:border-white/12 dark:bg-white/[0.025]"
              >
                <button
                  type="button"
                  onClick={() => onToggleGroup(group, section)}
                  aria-expanded={!isCollapsed}
                  data-testid={`a2z-group-toggle-${group.id}`}
                  className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />
                    )}
                    <h3 className="truncate font-display text-sm font-extrabold text-ink sm:text-base">
                      {group.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold tabular-nums text-ink-muted">
                      {group.missingItems
                        ? `${group.missingItems} pending import`
                        : `${grpSummary?.problemsDone ?? 0} / ${grpSummary?.problemsTotal ?? group.items.length}`}
                    </span>
                    {!group.missingItems && (
                      <div className="hidden w-24 sm:block">
                        <ProgressBar
                          value={grpSummary?.problemsDone ?? 0}
                          max={grpSummary?.problemsTotal ?? 1}
                          size="sm"
                          variant="month"
                          month={3}
                        />
                      </div>
                    )}
                  </div>
                </button>

                {!isCollapsed && (
                  <div className="border-t border-black/10 px-2.5 py-2.5 dark:border-white/10 sm:px-3">
                    {group.missingItems ? (
                      <div
                        data-testid={`a2z-missing-placeholder-${group.id}`}
                        className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-amber-500/45 bg-amber-50/70 p-3.5 sm:flex-row sm:items-center dark:bg-amber-950/30"
                      >
                        <div className="flex w-full min-w-0 items-start gap-3 sm:w-auto sm:flex-1 sm:items-center">
                          <Mascot mood="thinking" size="sm" className="shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-extrabold text-ink">
                              Items for this group are missing in the data, will be added soon
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {group.missingItems} FAQ items are marked as placeholder and excluded from problem totals until verified.
                            </p>
                          </div>
                        </div>
                        <a
                          href={TUF_CANONICAL_SHEET_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#1F2430]/20 bg-white px-3 py-1.5 text-xs font-extrabold text-brand-red hover:bg-month-1-tint/50 dark:border-white/15 dark:bg-[#141B30]"
                        >
                          <span>Open TUF Sheet</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    ) : (
                      <div role="list" className="space-y-2">
                        {group.items.map((item) => (
                          <A2zRow
                            key={item.id}
                            item={item}
                            compact={compact}
                            matchedQuestion={matchedByItemId.get(item.id) ?? null}
                            onToggleDone={onToggleDone}
                            onToggleBookmark={onToggleBookmark}
                            onOpenNote={onOpenNote}
                            onOpenEditLinks={onOpenEditLinks}
                            onLogDsa={onLogDsa}
                            onQuickSyncFromTracker={onQuickSyncFromTracker}
                            onResetItem={onResetItem}
                            onOpenLink={onOpenLink}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {section.contest && (
            <div
              data-testid={`a2z-contest-${section.slug}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-indigo-400/40 bg-indigo-50/75 px-4 py-3 dark:border-indigo-400/30 dark:bg-indigo-950/35"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold text-ink">
                    Contest: {section.contest.contestProblemsCount ?? 3} problems,{' '}
                    {section.contest.contestDuration || '2 hours'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Timed checkpoint at the end of {section.title} (excluded from problem totals).
                  </p>
                </div>
              </div>
              <a
                href={TUF_CANONICAL_SHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#1F2430] bg-white px-3.5 py-2 text-xs font-extrabold text-ink shadow-[0_2px_0_0_#1F2430] hover:bg-indigo-100 dark:border-indigo-400/50 dark:bg-[#141B30]"
              >
                <span>Start on takeUforward</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </Card>
    </section>
  );
});
