// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PBP3MIGVMB
import { useState } from 'react';
import { Code2, Save } from 'lucide-react';
import { BottomSheet, Button } from '@/components/ui';
import type { A2zCustomItem } from '@/data/a2z/types';

export interface A2zCustomNoteSheetProps {
  item: A2zCustomItem | null;
  onClose: () => void;
  onSave: (patch: {
    approach: string;
    notes: string;
    timeComplexity: string;
    spaceComplexity: string;
  }) => Promise<void>;
}

export function A2zCustomNoteSheet({ item, onClose, onSave }: A2zCustomNoteSheetProps) {
  const syncKey = `${item?.id ?? ''}|${item?.updatedAt ?? ''}`;
  const [prevKey, setPrevKey] = useState(syncKey);
  const [approach, setApproach] = useState(item?.approach ?? '');
  const [notes, setNotes] = useState(item?.notes ?? '');
  const [tc, setTc] = useState(item?.timeComplexity ?? '');
  const [sc, setSc] = useState(item?.spaceComplexity ?? '');
  const [mono, setMono] = useState(false);
  const [saving, setSaving] = useState(false);

  if (prevKey !== syncKey) {
    setPrevKey(syncKey);
    setApproach(item?.approach ?? '');
    setNotes(item?.notes ?? '');
    setTc(item?.timeComplexity ?? '');
    setSc(item?.spaceComplexity ?? '');
  }

  const handleSave = async () => {
    if (!item || saving) return;
    setSaving(true);
    try {
      await onSave({
        approach: approach.slice(0, 4000),
        notes: notes.slice(0, 2000),
        timeComplexity: tc.trim().slice(0, 80),
        spaceComplexity: sc.trim().slice(0, 80),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={Boolean(item)}
      onClose={onClose}
      title={item ? `Approach & Notes: ${item.title}` : 'Approach & Notes'}
      description="Save your intuition, edge cases, complexity, and short code snippets."
    >
      <div className="space-y-3 pb-4">
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
              Time Complexity
            </span>
            <input
              type="text"
              maxLength={80}
              value={tc}
              onChange={(e) => setTc(e.target.value)}
              placeholder="O(n log n)"
              className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 text-base text-ink dark:border-white/15 dark:bg-[#0D1322]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
              Space Complexity
            </span>
            <input
              type="text"
              maxLength={80}
              value={sc}
              onChange={(e) => setSc(e.target.value)}
              placeholder="O(1)"
              className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 text-base text-ink dark:border-white/15 dark:bg-[#0D1322]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
              My Approach ({approach.length}/4000)
            </span>
            <button
              type="button"
              onClick={() => setMono((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1F2430]/20 px-2 py-0.5 text-[11px] font-bold text-ink-muted hover:text-ink dark:border-white/15"
            >
              <Code2 className="h-3 w-3" />
              {mono ? 'Normal text' : 'Code monospace'}
            </button>
          </div>
          <textarea
            rows={5}
            maxLength={4000}
            value={approach}
            onChange={(e) => setApproach(e.target.value)}
            placeholder="Key insight, algorithm steps, or snippet..."
            className={`w-full rounded-xl border-2 border-[#1F2430]/20 bg-white p-3 text-base text-ink focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322] ${
              mono ? 'font-mono text-sm' : ''
            }`}
          />
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
            Quick Notes ({notes.length}/2000)
          </span>
          <textarea
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Edge cases, mistakes to avoid..."
            className="w-full rounded-xl border-2 border-[#1F2430]/20 bg-white p-3 text-base text-ink focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={saving}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={() => void handleSave()}
          >
            Save
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
