// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-KPWBIG7QWB
import { useEffect, useRef, useState } from 'react';
import { Check, StickyNote, Trash2 } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import type { A2zItem } from '@/data/a2z/types';

export interface A2zNoteModalProps {
  item: A2zItem | null;
  initialNote: string;
  onClose: () => void;
  onSave: (note: string) => Promise<void> | void;
}

export function A2zNoteModal({ item, initialNote, onClose, onSave }: A2zNoteModalProps) {
  const syncKey = `${item?.id ?? ''}|${initialNote}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  const [draft, setDraft] = useState(initialNote);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timerRef = useRef<number | null>(null);
  const lastSavedRef = useRef(initialNote);

  if (prevSyncKey !== syncKey) {
    setPrevSyncKey(syncKey);
    setDraft(initialNote);
    setSaveState('idle');
  }

  useEffect(() => {
    lastSavedRef.current = initialNote;
  }, [initialNote, item?.id]);

  useEffect(() => {
    if (!item || draft === lastSavedRef.current) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSaveState('saving');
      lastSavedRef.current = draft;
      void Promise.resolve(onSave(draft)).then(() => {
        setSaveState('saved');
      });
    }, 600);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [draft, item, onSave]);

  const handleClose = async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (item && draft !== lastSavedRef.current) {
      lastSavedRef.current = draft;
      await Promise.resolve(onSave(draft));
    }
    onClose();
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={() => void handleClose()}
      title={item ? `Notes: ${item.title}` : 'Problem Notes'}
      description="Capture intuition, time/space complexity, edge cases, or mistakes to revisit."
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => setDraft('')}
            disabled={draft.length === 0}
          >
            Clear note
          </Button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink-muted">
              {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : ''}
            </span>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Check className="h-4 w-4" />}
              onClick={() => void handleClose()}
              data-testid="a2z-note-save-btn"
            >
              Done
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <StickyNote className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
            Markdown / plain text (autosaves)
          </span>
          <span className="tabular-nums">{draft.length} / 2000</span>
        </div>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 2000))}
          rows={6}
          maxLength={2000}
          placeholder="Approach: HashMap in single pass O(n) time, O(n) space..."
          data-testid="a2z-note-textarea"
          className="toy-inset w-full rounded-2xl border-2 border-[#1F2430]/20 bg-white px-3.5 py-3 text-base text-ink placeholder:text-ink-muted/60 focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
        />
      </div>
    </Modal>
  );
}
