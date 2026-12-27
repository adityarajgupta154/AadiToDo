// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JOVYC57AEB
import { useState } from 'react';
import { Check, Link2, RotateCcw } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui';
import { ALLOWED_A2Z_HOSTS, validateA2zOverrideUrl } from '@/data/a2z/linkOverrides';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import type { A2zItem, A2zLinkOverride } from '@/data/a2z/types';

export interface A2zEditLinksModalProps {
  item: A2zItem | null;
  currentOverride?: A2zLinkOverride;
  onClose: () => void;
  onSave: (override: A2zLinkOverride) => Promise<void> | void;
  onReset: () => Promise<void> | void;
}

export function A2zEditLinksModal({
  item,
  currentOverride,
  onClose,
  onSave,
  onReset,
}: A2zEditLinksModalProps) {
  const syncKey = `${item?.id ?? ''}|${currentOverride?.leetcode ?? ''}|${currentOverride?.tuf ?? ''}`;
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  const [lcUrl, setLcUrl] = useState(currentOverride?.leetcode ?? '');
  const [tufUrl, setTufUrl] = useState(currentOverride?.tuf ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (prevSyncKey !== syncKey) {
    setPrevSyncKey(syncKey);
    setLcUrl(currentOverride?.leetcode ?? '');
    setTufUrl(currentOverride?.tuf ?? '');
    setError(null);
  }

  if (!item) {
    return (
      <Modal open={false} onClose={onClose} title="Edit Links">
        <div />
      </Modal>
    );
  }

  const resolvedDefault = resolveA2zItemLinks(item, undefined);
  const lcPreview = resolveA2zItemLinks(item, {
    leetcode: lcUrl.trim() || undefined,
    tuf: tufUrl.trim() || undefined,
  });

  const handleSave = async () => {
    const next: A2zLinkOverride = {};
    if (lcUrl.trim()) {
      const check = validateA2zOverrideUrl(lcUrl);
      if (!check.valid || !check.normalized) {
        setError(`LeetCode URL: ${check.reason ?? 'Invalid URL'}`);
        return;
      }
      next.leetcode = check.normalized;
    }
    if (tufUrl.trim()) {
      const check = validateA2zOverrideUrl(tufUrl);
      if (!check.valid || !check.normalized) {
        setError(`takeUforward URL: ${check.reason ?? 'Invalid URL'}`);
        return;
      }
      next.tuf = check.normalized;
    }

    setError(null);
    setSaving(true);
    try {
      await Promise.resolve(onSave(next));
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Could not save override');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await Promise.resolve(onReset());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={`Edit Links: ${item.title}`}
      description={`HTTPS only. Allowed hosts: ${ALLOWED_A2Z_HOSTS.join(', ')}`}
      size="md"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={() => void handleReset()}
            disabled={saving || (!currentOverride?.leetcode && !currentOverride?.tuf)}
          >
            Reset to default
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Check className="h-4 w-4" />}
              loading={saving}
              onClick={() => void handleSave()}
              data-testid="a2z-edit-links-save"
            >
              Save links
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#1F2430]/15 bg-black/[0.025] p-3 text-xs dark:border-white/10 dark:bg-white/[0.04]">
          <Link2 className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          <span className="font-semibold text-ink">Current status:</span>
          <Badge
            variant={
              lcPreview.leetcode.mode === 'override'
                ? 'gold'
                : lcPreview.leetcode.mode === 'verified'
                  ? 'success'
                  : 'yellow'
            }
          >
            LC: {lcPreview.leetcode.mode === 'override' ? 'Custom' : lcPreview.leetcode.mode}
          </Badge>
          <Badge
            variant={
              lcPreview.tuf.mode === 'override'
                ? 'gold'
                : lcPreview.tuf.mode === 'verified'
                  ? 'success'
                  : 'info'
            }
          >
            TUF: {lcPreview.tuf.mode === 'override' ? 'Custom' : lcPreview.tuf.mode}
          </Badge>
        </div>

        <label className="block space-y-1.5">
          <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
            LeetCode / Coding Practice URL
          </span>
          <input
            type="url"
            value={lcUrl}
            onChange={(e) => setLcUrl(e.target.value)}
            placeholder={resolvedDefault.leetcode.href}
            data-testid="a2z-edit-lc-input"
            className="toy-inset min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base text-ink placeholder:text-ink-muted/60 focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
          />
          <span className="block text-[11px] text-ink-muted">
            Default: {resolvedDefault.leetcode.mode === 'verified' ? resolvedDefault.leetcode.href : 'Search on LeetCode'}
          </span>
        </label>

        <label className="block space-y-1.5">
          <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
            takeUforward URL
          </span>
          <input
            type="url"
            value={tufUrl}
            onChange={(e) => setTufUrl(e.target.value)}
            placeholder={resolvedDefault.tuf.href}
            data-testid="a2z-edit-tuf-input"
            className="toy-inset min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base text-ink placeholder:text-ink-muted/60 focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-200">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
