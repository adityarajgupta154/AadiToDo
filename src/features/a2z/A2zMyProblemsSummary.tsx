// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-P5VIBKFK6P
import { memo, useMemo, useState } from 'react';
import { Download, ExternalLink, ListFilter, Plus, Sparkles } from 'lucide-react';
import { Badge, Button, Card, Modal } from '@/components/ui';
import {
  computeCustomBreakdown,
  downloadCustomProblemsCsv,
} from '@/data/a2z/customHelpers';
import {
  A2Z_PLATFORM_BY_ID,
  A2Z_PLATFORMS,
  type A2zPlatformId,
} from '@/data/a2z/platforms';
import type { A2zCustomItem, A2zCustomSectionDoc, A2zSheet } from '@/data/a2z/types';

export interface A2zMyProblemsSummaryProps {
  sheet: A2zSheet;
  customBySection: Record<string, A2zCustomSectionDoc | undefined>;
  extraTotalCount: number;
  extraSolvedCount: number;
  onAddProblem: () => void;
  onLoadAll: () => void;
  onEditItem: (item: A2zCustomItem) => void;
}

export const A2zMyProblemsSummary = memo(function A2zMyProblemsSummary({
  sheet,
  customBySection,
  extraTotalCount,
  extraSolvedCount,
  onAddProblem,
  onLoadAll,
  onEditItem,
}: A2zMyProblemsSummaryProps) {
  const [listModalOpen, setListModalOpen] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const breakdown = useMemo(
    () => computeCustomBreakdown(customBySection),
    [customBySection]
  );

  const sectionTitleById = useMemo(
    () => new Map(sheet.sections.map((s) => [s.id, s.title])),
    [sheet.sections]
  );

  const filteredTableItems = useMemo(() => {
    return breakdown.allItems.filter((item) => {
      if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [breakdown.allItems, platformFilter, statusFilter]);

  const maxPlatformCount = Math.max(1, ...(breakdown.byPlatform.map((p) => p.count)));

  return (
    <>
      <Card
        accent="month4"
        radius="md"
        padding="sm"
        className="mb-4"
        data-testid="a2z-my-problems-summary"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-300" aria-hidden="true" />
            <h2 className="font-display text-sm font-extrabold text-ink sm:text-base">
              My Extra Problems
            </h2>
            <Badge variant="info">
              {extraSolvedCount}/{extraTotalCount} solved
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {extraTotalCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={<ListFilter className="h-3.5 w-3.5" />}
                onClick={() => {
                  onLoadAll();
                  setListModalOpen(true);
                }}
                data-testid="a2z-view-all-custom-btn"
              >
                View all ({extraTotalCount})
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="gold"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={onAddProblem}
              data-testid="a2z-summary-add-btn"
            >
              Add problem
            </Button>
          </div>
        </div>

        {extraTotalCount === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">
            Solved a problem on GFG, Codeforces, CodeChef, Coding Ninjas, CSES, or LeetCode? Add it under any A2Z topic with its link &amp; notes.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {/* By Platform mini bars */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                By Platform
              </p>
              {breakdown.byPlatform.length > 0 ? (
                breakdown.byPlatform.slice(0, 4).map((row) => (
                  <div key={row.platform} className="flex items-center gap-2 text-xs">
                    <span className="w-20 truncate font-semibold text-ink">{row.label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((row.count / maxPlatformCount) * 100)}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                    <span className="w-5 text-right font-extrabold tabular-nums text-ink-muted">
                      {row.count}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-[11px] text-ink-muted">Expand a section or tap View all.</p>
              )}
            </div>

            {/* By Difficulty */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                By Difficulty
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full border border-emerald-500/35 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                  Easy {breakdown.byDifficulty.Easy}
                </span>
                <span className="rounded-full border border-amber-500/35 bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                  Med {breakdown.byDifficulty.Medium}
                </span>
                <span className="rounded-full border border-pink-500/35 bg-pink-50 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-pink-800 dark:bg-pink-950/70 dark:text-pink-200">
                  Hard {breakdown.byDifficulty.Hard}
                </span>
              </div>
            </div>

            {/* Recent additions */}
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                Recent
              </p>
              {breakdown.recentItems.slice(0, 3).map((it) => (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onEditItem(it)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-0.5 text-left text-xs font-semibold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <span className="truncate">{it.title}</span>
                  <span className="shrink-0 text-[10px] font-bold text-ink-muted">
                    {A2Z_PLATFORM_BY_ID[it.platform as A2zPlatformId]?.shortLabel ?? 'WEB'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Flat "View all my problems" Modal */}
      <Modal
        open={listModalOpen}
        onClose={() => setListModalOpen(false)}
        title={`All My Extra Problems (${filteredTableItems.length})`}
        description="Sorted by solved/created date. Filter by platform or status, or export CSV."
        size="lg"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter custom problems by platform"
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-xs font-bold text-ink dark:border-white/15 dark:bg-[#141B30]"
              >
                <option value="all">All Platforms</option>
                {A2Z_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter custom problems by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-xs font-bold text-ink dark:border-white/15 dark:bg-[#141B30]"
              >
                <option value="all">All Statuses</option>
                <option value="solved">Solved</option>
                <option value="revisit">Revisit</option>
                <option value="stuck">Stuck</option>
                <option value="todo">To-do</option>
              </select>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              disabled={filteredTableItems.length === 0}
              onClick={() => downloadCustomProblemsCsv(filteredTableItems, sectionTitleById)}
            >
              Export CSV
            </Button>
          </div>

          <div className="max-h-[55dvh] space-y-2 overflow-y-auto pr-1">
            {filteredTableItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#1F2430]/20 p-6 text-center text-xs text-ink-muted dark:border-white/15">
                No matching custom problems found.
              </p>
            ) : (
              filteredTableItems.map((it) => {
                const pMeta =
                  A2Z_PLATFORM_BY_ID[it.platform as A2zPlatformId] ?? A2Z_PLATFORM_BY_ID.other;
                return (
                  <div
                    key={it.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1F2430]/15 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-[#141B30]"
                  >
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          setListModalOpen(false);
                          onEditItem(it);
                        }}
                        className="block max-w-full truncate text-left font-bold text-ink hover:text-brand-red"
                      >
                        {it.title}
                      </button>
                      <p className="text-[11px] text-ink-muted">
                        {sectionTitleById.get(it.sectionId) ?? it.sectionId} · {it.level} · {it.status}
                        {it.solvedOn ? ` · ${it.solvedOn}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${pMeta.badgeClass}`}
                      >
                        {pMeta.shortLabel}
                      </span>
                      {it.url && (
                        <a
                          href={it.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${it.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2430]/15 hover:bg-black/5 dark:border-white/15"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>
    </>
  );
});
