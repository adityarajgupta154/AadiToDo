// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DHW4YM5SQB
import { memo, useEffect, useMemo } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, Plus, Sparkles, Trophy } from 'lucide-react';
import { Badge, Card, Mascot, ProgressBar } from '@/components/ui';
import { getMyProblemsGroupId } from '@/data/a2z/customHelpers';
import { TUF_CANONICAL_SHEET_URL } from '@/data/a2z/links';
import { computeSectionProgress } from '@/data/a2z/progress';
import type {
  A2zCustomItem,
  A2zCustomStatus,
  A2zGroup,
  A2zItem,
  A2zSection,
} from '@/data/a2z/types';
import type { LeetCodeQuestionDoc } from '@/types';
import { A2zCustomRow } from './A2zCustomRow';
import { A2zRow } from './A2zRow';
import { useA2zStore } from './a2zProgressStore';
import {
  releaseCustomSectionListener,
  retainCustomSectionListener,
  useA2zCustomStore,
} from './a2zCustomStore';

export interface A2zSectionCardProps {
  uid?: string;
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
  onOpenExtraLinks: (item: A2zItem) => void;
  onLogDsa: (item: A2zItem, statusOverride?: 'Solved' | 'Stuck') => void;
  onQuickSyncFromTracker: (item: A2zItem, question: LeetCodeQuestionDoc) => void;
  onResetItem: (item: A2zItem) => void;
  onOpenLink: (item: A2zItem) => void;
  // Task S5 custom problem handlers
  onAddCustomProblem: (sectionId: string, groupId?: string) => void;
  onToggleCustomDone: (item: A2zCustomItem, nextDone: boolean) => void;
  onToggleCustomBookmark: (item: A2zCustomItem) => void;
  onOpenCustomNote: (item: A2zCustomItem) => void;
  onEditCustom: (item: A2zCustomItem) => void;
  onMoveCustom: (item: A2zCustomItem) => void;
  onLogCustomDsa: (item: A2zCustomItem) => void;
  onSetCustomStatus: (item: A2zCustomItem, status: A2zCustomStatus) => void;
  onDuplicateCustom: (item: A2zCustomItem) => void;
  onDeleteCustom: (item: A2zCustomItem) => void;
}

/**
 * Memoized A2Z section card subscribed strictly to its own `progressBySection[section.id]`.
 * Lazily subscribes to `a2zCustom/{section.id}` ONLY when at least one group in this section is expanded.
 */
export const A2zSectionCard = memo(function A2zSectionCard({
  uid,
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
  onOpenExtraLinks,
  onLogDsa,
  onQuickSyncFromTracker,
  onResetItem,
  onOpenLink,
  onAddCustomProblem,
  onToggleCustomDone,
  onToggleCustomBookmark,
  onOpenCustomNote,
  onEditCustom,
  onMoveCustom,
  onLogCustomDsa,
  onSetCustomStatus,
  onDuplicateCustom,
  onDeleteCustom,
}: A2zSectionCardProps) {
  const secDoc = useA2zStore((s) => s.progressBySection[section.id]);
  const secCountMeta = useA2zStore((s) => s.settings?.customCounts?.[section.id]);
  const customDoc = useA2zCustomStore((s) => s.customBySection[section.id]);

  const hasExpandedOfficialGroup = useMemo(
    () => section.groups.some((g) => !collapsedSet.has(g.id)),
    [collapsedSet, section.groups]
  );

  // Lazy per-section Firestore listener for custom problems (only when expanded OR aggregate count > 0)
  const shouldListenCustom = hasExpandedOfficialGroup || (secCountMeta?.total ?? 0) > 0;
  useEffect(() => {
    if (!uid || !shouldListenCustom) return;
    retainCustomSectionListener(uid, section.id);
    return () => releaseCustomSectionListener(section.id);
  }, [section.id, shouldListenCustom, uid]);

  const secSummary = useMemo(
    () => computeSectionProgress(section, secDoc),
    [section, secDoc]
  );

  const customItemsByGroup = useMemo(() => {
    const map = new Map<string, A2zCustomItem[]>();
    const all = Object.values(customDoc?.items ?? {});
    for (const item of all) {
      if (!item) continue;
      const gId = item.groupId || getMyProblemsGroupId(section.id);
      const list = map.get(gId) ?? [];
      list.push(item);
      map.set(gId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.order - b.order);
    }
    return map;
  }, [customDoc?.items, section.id]);

  const totalMineInSection = useMemo(() => {
    if (customDoc?.items) return Object.keys(customDoc.items).length;
    return secCountMeta?.total ?? 0;
  }, [customDoc?.items, secCountMeta?.total]);

  // Extra custom groups + auto "My Problems" group when it has items
  const extraCustomGroups = useMemo(() => {
    const officialIds = new Set(section.groups.map((g) => g.id));
    const groupsList: Array<{ id: string; title: string; items: A2zCustomItem[] }> = [];

    const userGroups = Object.values(customDoc?.groups ?? {}).sort((a, b) => a.order - b.order);
    for (const ug of userGroups) {
      if (officialIds.has(ug.id)) continue;
      groupsList.push({
        id: ug.id,
        title: ug.name,
        items: customItemsByGroup.get(ug.id) ?? [],
      });
    }

    const myGroupId = getMyProblemsGroupId(section.id);
    const myItems = customItemsByGroup.get(myGroupId) ?? [];
    if (myItems.length > 0 && !userGroups.some((g) => g.id === myGroupId)) {
      groupsList.push({
        id: myGroupId,
        title: 'My Problems',
        items: myItems,
      });
    }

    // Any orphaned custom item whose groupId doesn't match official or user groups
    const knownIds = new Set([...officialIds, ...groupsList.map((g) => g.id)]);
    for (const [gId, items] of customItemsByGroup.entries()) {
      if (!knownIds.has(gId) && items.length > 0) {
        groupsList.push({ id: gId, title: 'My Problems', items });
      }
    }

    return groupsList;
  }, [customDoc?.groups, customItemsByGroup, section.groups, section.id]);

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
                {totalMineInSection > 0 && (
                  <span className="inline-flex items-center rounded-full border border-purple-400/50 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                    +{totalMineInSection} mine
                  </span>
                )}
                {isComplete && (
                  <Badge variant="success">
                    <Sparkles className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Section Complete!
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink-muted">
                {secSummary.problemsDone} / {secSummary.problemsTotal} problems
                {totalMineInSection > 0 && ` (+${totalMineInSection} mine)`}
                {secSummary.lecturesTotal > 0 &&
                  ` · ${secSummary.lecturesDone}/${secSummary.lecturesTotal} theory`}
                {secSummary.bookmarkedCount > 0 &&
                  ` · ${secSummary.bookmarkedCount} bookmarked`}
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="flex-1 sm:w-44">
              <ProgressBar
                value={secSummary.problemsDone}
                max={secSummary.problemsTotal}
                variant="month"
                month={isComplete ? 5 : 1}
                showLabel
              />
            </div>
            <button
              type="button"
              onClick={() => onAddCustomProblem(section.id)}
              title={`Add my problem to ${section.title}`}
              aria-label={`Add my problem to ${section.title}`}
              data-testid={`a2z-section-add-${section.slug}`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1F2430]/20 bg-white text-purple-700 hover:border-purple-500 hover:bg-purple-50 dark:border-white/15 dark:bg-[#141B30] dark:text-purple-300"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Official Groups inside Section */}
        <div className="mt-4 space-y-3">
          {section.groups.map((group) => {
            const grpSummary = secSummary.groups.find((g) => g.groupId === group.id);
            const isCollapsed = collapsedSet.has(group.id);
            const customInGroup = customItemsByGroup.get(group.id) ?? [];

            return (
              <div
                key={group.id}
                id={`a2z-group-${group.id}`}
                className="scroll-mt-32 overflow-hidden rounded-2xl border border-[#1F2430]/15 bg-black/[0.015] dark:border-white/12 dark:bg-white/[0.025]"
              >
                <div className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                  <button
                    type="button"
                    onClick={() => onToggleGroup(group, section)}
                    aria-expanded={!isCollapsed}
                    data-testid={`a2z-group-toggle-${group.id}`}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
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
                    {customInGroup.length > 0 && (
                      <span className="shrink-0 rounded-full border border-purple-400/45 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                        +{customInGroup.length} mine
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold tabular-nums text-ink-muted">
                      {group.missingItems
                        ? `${group.missingItems} pending import`
                        : `${grpSummary?.problemsDone ?? 0} / ${grpSummary?.problemsTotal ?? group.items.length}`}
                    </span>
                    {!group.missingItems && (
                      <div className="hidden w-20 sm:block">
                        <ProgressBar
                          value={grpSummary?.problemsDone ?? 0}
                          max={grpSummary?.problemsTotal ?? 1}
                          size="sm"
                          variant="month"
                          month={3}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddCustomProblem(section.id, group.id);
                      }}
                      title={`Add my problem to ${group.title}`}
                      aria-label={`Add my problem to ${group.title}`}
                      data-testid={`a2z-group-add-${group.id}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1F2430]/15 bg-white text-purple-700 hover:border-purple-500 hover:bg-purple-50 dark:border-white/15 dark:bg-[#141B30] dark:text-purple-300"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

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
                            onOpenExtraLinks={onOpenExtraLinks}
                            onLogDsa={onLogDsa}
                            onQuickSyncFromTracker={onQuickSyncFromTracker}
                            onResetItem={onResetItem}
                            onOpenLink={onOpenLink}
                          />
                        ))}
                        {customInGroup.map((cItem) => (
                          <A2zCustomRow
                            key={cItem.id}
                            item={cItem}
                            compact={compact}
                            onToggleDone={onToggleCustomDone}
                            onToggleBookmark={onToggleCustomBookmark}
                            onOpenNote={onOpenCustomNote}
                            onEdit={onEditCustom}
                            onMove={onMoveCustom}
                            onLogDsa={onLogCustomDsa}
                            onSetStatus={onSetCustomStatus}
                            onDuplicate={onDuplicateCustom}
                            onDelete={onDeleteCustom}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Custom groups + auto "My Problems" group at end of section */}
          {extraCustomGroups.map((cg) => (
            <div
              key={cg.id}
              data-testid={`a2z-custom-group-${cg.id}`}
              className="overflow-hidden rounded-2xl border-2 border-purple-400/35 bg-purple-50/35 dark:border-purple-400/25 dark:bg-purple-950/15"
            >
              <div className="flex min-h-[44px] items-center justify-between gap-2 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-sm font-extrabold text-purple-950 dark:text-purple-200">
                    {cg.title}
                  </h3>
                  <span className="rounded-full border border-purple-400/45 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 dark:bg-purple-950/80 dark:text-purple-200">
                    {cg.items.length} mine
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddCustomProblem(section.id, cg.id)}
                  aria-label={`Add problem to ${cg.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-purple-400/35 bg-white text-purple-700 hover:bg-purple-100 dark:bg-[#141B30] dark:text-purple-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              {cg.items.length > 0 && (
                <div role="list" className="space-y-2 border-t border-purple-400/20 px-2.5 py-2.5 sm:px-3">
                  {cg.items.map((cItem) => (
                    <A2zCustomRow
                      key={cItem.id}
                      item={cItem}
                      compact={compact}
                      onToggleDone={onToggleCustomDone}
                      onToggleBookmark={onToggleCustomBookmark}
                      onOpenNote={onOpenCustomNote}
                      onEdit={onEditCustom}
                      onMove={onMoveCustom}
                      onLogDsa={onLogCustomDsa}
                      onSetStatus={onSetCustomStatus}
                      onDuplicate={onDuplicateCustom}
                      onDelete={onDeleteCustom}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}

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
