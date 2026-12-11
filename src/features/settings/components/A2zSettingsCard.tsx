import { useMemo, useState } from 'react';
import { BookMarked, RotateCcw, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Modal, useToast } from '@/components/ui';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import type { A2zAutoLogMode } from '@/data/a2z/types';
import {
  DEFAULT_A2Z_WEEK_MAPPINGS,
  DEFAULT_A2Z_WEEK_MAP_BY_ID,
  getEffectiveWeekGroupIds,
} from '@/data/a2z/weekMap';
import {
  resetA2zProgressAction,
  updateA2zAutoLogMode,
  updateA2zPaceTarget,
  updateA2zSyncFromTracker,
  updateA2zWeekMapOverrides,
  useA2zSync,
} from '@/features/a2z/useA2zStore';
import { useAuth } from '@/features/auth/useAuth';

export function A2zSettingsCard() {
  const { user } = useAuth();
  const toast = useToast();
  const { settings, progressBySection } = useA2zSync(0);

  const storedPace = settings?.paceTargetPerWeek ?? 15;
  const [prevPace, setPrevPace] = useState(storedPace);
  const [paceInput, setPaceInput] = useState(String(storedPace));
  if (prevPace !== storedPace) {
    setPrevPace(storedPace);
    setPaceInput(String(storedPace));
  }

  const autoLogMode: A2zAutoLogMode = settings?.autoLogMode ?? 'ask';
  const syncFromTracker = Boolean(settings?.syncFromTracker);

  const [selectedWeekId, setSelectedWeekId] = useState('w1');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const allGroups = useMemo(
    () =>
      A2Z_SHEET.sections.flatMap((sec) =>
        sec.groups.map((grp) => ({
          id: grp.id,
          label: `${sec.title} · ${grp.title}`,
        }))
      ),
    []
  );

  const activeGroupIds = useMemo(
    () => getEffectiveWeekGroupIds(selectedWeekId, settings),
    [selectedWeekId, settings]
  );

  const solvedA2zCount = useMemo(() => {
    let total = 0;
    for (const sec of Object.values(progressBySection)) {
      for (const item of Object.values(sec?.items ?? {})) {
        if (item?.done) total += 1;
      }
    }
    return total;
  }, [progressBySection]);

  const handleSavePace = async () => {
    const parsed = Number.parseInt(paceInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 200) {
      toast.error('Pace target must be between 1 and 200 problems/week.');
      return;
    }
    await updateA2zPaceTarget(user?.uid, parsed);
    toast.success(`A2Z pace target updated to ${parsed} problems/week.`);
  };

  const handleToggleWeekGroup = async (groupId: string) => {
    const prevOverrides = { ...(settings?.weekMapOverrides ?? {}) };
    const current = new Set(activeGroupIds);
    if (current.has(groupId)) {
      if (current.size <= 1) {
        toast.info('Keep at least 1 A2Z group assigned to a week.');
        return;
      }
      current.delete(groupId);
    } else {
      if (current.size >= 15) {
        toast.error('Maximum 15 A2Z groups per week.');
        return;
      }
      current.add(groupId);
    }
    prevOverrides[selectedWeekId] = [...current];
    await updateA2zWeekMapOverrides(user?.uid, prevOverrides);
    toast.success(`Updated A2Z mapping for ${selectedWeekId.toUpperCase()}.`);
  };

  const handleResetWeekMap = async () => {
    const prevOverrides = { ...(settings?.weekMapOverrides ?? {}) };
    delete prevOverrides[selectedWeekId];
    await updateA2zWeekMapOverrides(user?.uid, prevOverrides);
    toast.info(`Restored default A2Z mapping for ${selectedWeekId.toUpperCase()}.`);
  };

  const handleConfirmResetA2z = async () => {
    if (!user?.uid || resetting) return;
    setResetting(true);
    try {
      const removed = await resetA2zProgressAction(user.uid);
      toast.success(
        removed > 0
          ? `Reset A2Z progress (${removed} section docs cleared).`
          : 'A2Z progress cleared.'
      );
      setResetModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to reset A2Z progress.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <Card accent="month3" radius="md" className="mt-6" data-testid="a2z-settings-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            <h2 className="font-display text-base font-extrabold text-ink sm:text-lg">
              Striver&apos;s A2Z Sheet Settings
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Configure weekly A2Z pace, DSA tracker sync rules, custom week mappings, and reset controls.
          </p>
        </div>
        <Badge variant="info">{solvedA2zCount} items ticked</Badge>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {/* Pace Target */}
        <div className="rounded-2xl border border-[#1F2430]/12 bg-black/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <label
            htmlFor="settings-a2z-pace"
            className="block font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted"
          >
            Weekly A2Z Pace Target (problems/week)
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="settings-a2z-pace"
              type="number"
              min={1}
              max={200}
              value={paceInput}
              onChange={(e) => setPaceInput(e.target.value)}
              className="min-h-[44px] w-28 rounded-xl border border-poster-border bg-white px-3 py-2 text-sm font-extrabold tabular-nums text-ink dark:border-white/15 dark:bg-[#141B30]"
            />
            <Button type="button" size="sm" variant="primary" onClick={() => void handleSavePace()}>
              Save Pace
            </Button>
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            Drives your projected completion date on A2Z Sheet &amp; Analytics.
          </p>
        </div>

        {/* Auto-log behavior */}
        <div className="rounded-2xl border border-[#1F2430]/12 bg-black/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
          <span className="block font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted">
            Auto-log Verified LeetCode ticks to DSA Tracker
          </span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['ask', 'always', 'never'] as A2zAutoLogMode[]).map((mode) => {
              const active = autoLogMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    void updateA2zAutoLogMode(user?.uid, mode).then(() =>
                      toast.success(`A2Z auto-log mode set to "${mode}".`)
                    )
                  }
                  data-testid={`a2z-autolog-mode-${mode}`}
                  className={`min-h-[44px] rounded-xl border-2 px-2 py-1.5 font-display text-xs font-extrabold capitalize transition-colors ${
                    active
                      ? 'border-[#1F2430] bg-ribbon-red text-white shadow-[0_2px_0_0_#8E0D22]'
                      : 'border-[#1F2430]/20 bg-white text-ink hover:border-brand-red dark:border-white/15 dark:bg-[#141B30]'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            Ask shows a one-tap prompt; Always auto-syncs without duplicates; Never disables prompts.
          </p>
        </div>
      </div>

      {/* Reverse sync toggle */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1F2430]/12 bg-black/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-extrabold text-ink">
            Sync from DSA Tracker into A2Z Sheet
          </p>
          <p className="text-xs text-ink-muted">
            When enabled, solving a matching LeetCode slug in your DSA Tracker automatically checks it off in Striver&apos;s A2Z Sheet. When off, A2Z shows a one-tap suggestion pill instead.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={syncFromTracker}
          onClick={() =>
            void updateA2zSyncFromTracker(user?.uid, !syncFromTracker).then(() =>
              toast.success(
                !syncFromTracker ? 'Reverse DSA -> A2Z sync enabled!' : 'Reverse auto-sync turned off.'
              )
            )
          }
          data-testid="a2z-sync-from-tracker-toggle"
          className={`inline-flex min-h-[44px] shrink-0 items-center rounded-xl border-2 px-4 py-2 font-display text-xs font-extrabold transition-colors ${
            syncFromTracker
              ? 'border-[#1F2430] bg-emerald-500 text-white'
              : 'border-[#1F2430]/25 bg-white text-ink dark:border-white/15 dark:bg-[#141B30]'
          }`}
        >
          {syncFromTracker ? 'On' : 'Off'}
        </button>
      </div>

      {/* Week-to-A2Z mapping customizer */}
      <div className="mt-4 rounded-2xl border border-[#1F2430]/12 bg-black/[0.02] p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-display text-sm font-extrabold text-ink">
              Customize Weekly A2Z Topic Mapping
            </p>
            <p className="text-xs text-ink-muted">
              Pick a roadmap week to edit which A2Z groups appear in &ldquo;A2Z This Week&rdquo;.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Select roadmap week for A2Z mapping"
              value={selectedWeekId}
              onChange={(e) => setSelectedWeekId(e.target.value)}
              className="min-h-[40px] rounded-xl border border-poster-border bg-white px-2.5 py-1.5 text-xs font-bold text-ink dark:border-white/15 dark:bg-[#141B30]"
            >
              {DEFAULT_A2Z_WEEK_MAPPINGS.map((m) => (
                <option key={m.weekId} value={m.weekId}>
                  W{m.weekIndex}: {m.label}
                </option>
              ))}
            </select>
            {settings?.weekMapOverrides?.[selectedWeekId] && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => void handleResetWeekMap()}
              >
                Reset W{DEFAULT_A2Z_WEEK_MAP_BY_ID.get(selectedWeekId)?.weekIndex ?? ''}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-3 flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-black/5 bg-white p-2.5 dark:border-white/10 dark:bg-[#141B30]">
          {allGroups.map((g) => {
            const active = activeGroupIds.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={active}
                onClick={() => void handleToggleWeekGroup(g.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? 'border-[#1F2430] bg-sky-600 text-white'
                    : 'border-poster-border/70 bg-black/[0.02] text-ink-muted hover:text-ink dark:border-white/15 dark:bg-white/[0.04]'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset A2Z Progress */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/60 bg-rose-50/70 p-3.5 dark:border-rose-500/35 dark:bg-rose-950/30">
        <div>
          <p className="font-display text-sm font-extrabold text-brand-red-deep dark:text-rose-200">
            Reset Striver A2Z Progress
          </p>
          <p className="text-xs text-ink-muted">
            Clears your A2Z checkboxes, notes, and bookmarks across all sections. Does not delete DSA Tracker questions.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="primary"
          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          onClick={() => setResetModalOpen(true)}
          data-testid="a2z-reset-progress-btn"
        >
          Reset A2Z Progress
        </Button>
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => !resetting && setResetModalOpen(false)}
        title="Reset Striver A2Z Progress?"
        description="This permanently clears all ticked A2Z problems, bookmarks, and A2Z notes in cloud sync."
        size="sm"
        footer={
          <>
            <Button variant="ghost" disabled={resetting} onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={resetting}
              disabled={resetting}
              onClick={() => void handleConfirmResetA2z()}
              data-testid="a2z-reset-confirm-btn"
            >
              Confirm Reset A2Z
            </Button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-ink-muted">
          Tip: Use <strong>Export JSON Backup</strong> above first if you might want to restore these
          A2Z items later.
        </p>
      </Modal>
    </Card>
  );
}
