// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LJUE4VXF7B
import { useState } from 'react';
import { ExternalLink, Link2, Plus, Trash2 } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import {
  A2Z_PLATFORM_BY_ID,
  extractHostnameDisplay,
  normalizeAndValidateCustomUrl,
  type A2zPlatformId,
} from '@/data/a2z/platforms';
import type { A2zExtraLink, A2zItem } from '@/data/a2z/types';

export interface A2zExtraLinksModalProps {
  item: A2zItem | null;
  links: A2zExtraLink[];
  onClose: () => void;
  onAdd: (link: A2zExtraLink) => Promise<void>;
  onRemove: (url: string) => Promise<void>;
}

export function A2zExtraLinksModal({
  item,
  links,
  onClose,
  onAdd,
  onRemove,
}: A2zExtraLinksModalProps) {
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!item) {
    return (
      <Modal open={false} onClose={onClose} title="Solution Links">
        <div />
      </Modal>
    );
  }

  const handleAdd = async () => {
    const check = normalizeAndValidateCustomUrl(url);
    if (!check.valid) {
      setError(check.reason ?? 'Invalid https:// link');
      return;
    }
    if (links.length >= 5) {
      setError('Maximum 5 extra solution links allowed per problem.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onAdd({
        url: check.normalized,
        platform: check.platform,
        label: label.trim() || undefined,
      });
      setUrl('');
      setLabel('');
    } catch (err) {
      setError((err as Error).message || 'Could not save link.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={`My Solution Links: ${item.title}`}
      description="Attach up to 5 alternative links (GFG, LeetCode, GitHub, blog notes, etc.)."
      size="md"
    >
      <div className="space-y-4">
        {links.length > 0 ? (
          <div className="space-y-2">
            {links.map((lk) => {
              const meta =
                A2Z_PLATFORM_BY_ID[lk.platform as A2zPlatformId] ?? A2Z_PLATFORM_BY_ID.other;
              const host = extractHostnameDisplay(lk.url);
              return (
                <div
                  key={lk.url}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#1F2430]/15 bg-black/[0.02] px-3 py-2 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <a
                        href={lk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 truncate text-xs font-bold text-brand-red hover:underline"
                      >
                        <span className="truncate">{lk.label || host || lk.url}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onRemove(lk.url)}
                    aria-label="Remove solution link"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[#1F2430]/20 p-3 text-xs text-ink-muted dark:border-white/15">
            No extra solution links attached yet.
          </p>
        )}

        <div className="space-y-2.5 border-t border-black/10 pt-3 dark:border-white/10">
          <label className="block space-y-1">
            <span className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
              Solution URL (https://)
            </span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://github.com/you/dsa/two-sum.java"
              className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base text-ink dark:border-white/15 dark:bg-[#0D1322]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
              Short Label (optional)
            </span>
            <input
              type="text"
              maxLength={60}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. My Java HashMap Solution"
              className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base text-ink dark:border-white/15 dark:bg-[#0D1322]"
            />
          </label>

          {error && (
            <p role="alert" aria-live="polite" className="text-xs font-bold text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Done
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={saving}
              leftIcon={links.length > 0 ? <Plus className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              disabled={!url.trim() || links.length >= 5}
              onClick={() => void handleAdd()}
            >
              Add Link
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
