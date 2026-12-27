// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6GBP372AMG
import { useMemo, useState, type FormEvent } from 'react';
import {
  BookOpen,
  BrainCircuit,
  ChevronDown,
  Code2,
  ExternalLink,
  Globe,
  Layers,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Server,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import { HandDrawnUnderline, MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
import { Badge, Button, Card, Modal, Skeleton, StaggerGrid, StaggerItem, TouchTarget, useToast } from '@/components/ui';
import { IMPORTANT_RULES } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import { useResources } from '@/hooks/useRoadmapData';
import {
  addResource,
  deleteResource,
  updateResource,
  type ResourceInput,
} from '@/lib/firestoreService';
import type { ResourceDoc } from '@/types';

const DEFAULT_CATEGORIES = [
  'Java + DSA',
  'Web Dev',
  'Python + ML',
  'Generative AI',
  'DevOps',
  'System Design',
] as const;

const CATEGORY_ICONS: Record<string, typeof BookOpen> = {
  'Java + DSA': Code2,
  'Web Dev': Globe,
  'Python + ML': BrainCircuit,
  'Generative AI': Sparkles,
  DevOps: Server,
  'System Design': Layers,
};

const CATEGORY_ACCENTS: Record<string, 'month4' | 'month5' | 'month3' | 'month1' | 'month6' | 'month2'> = {
  'Java + DSA': 'month4',
  'Web Dev': 'month5',
  'Python + ML': 'month3',
  'Generative AI': 'month4',
  DevOps: 'month1',
  'System Design': 'month2',
};

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:text-sm';

function isValidUrl(val: string): boolean {
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ResourcesPage() {
  const { user } = useAuth();
  const { resources, loading } = useResources();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceDoc | null>(null);
  const [categorySelect, setCategorySelect] = useState<string>('Java + DSA');
  const [customCategory, setCustomCategory] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ResourceDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'Java + DSA': true,
  });
  const [searchQuery, setSearchQuery] = useState('');

  const grouped = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const allCats = Array.from(
      new Set([...DEFAULT_CATEGORIES, ...resources.map((r) => r.category)])
    );
    return allCats
      .map((cat) => ({
        category: cat,
        items: resources.filter((r) => {
          if (r.category !== cat) return false;
          if (!q) return true;
          return r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
        }),
      }))
      .filter(
        (g) =>
          g.items.length > 0 ||
          (!q && DEFAULT_CATEGORIES.includes(g.category as (typeof DEFAULT_CATEGORIES)[number]))
      );
  }, [resources, searchQuery]);

  const openModal = (res?: ResourceDoc, defaultCategory = 'Java + DSA') => {
    setFormError('');
    if (res) {
      setEditing(res);
      if (DEFAULT_CATEGORIES.includes(res.category as (typeof DEFAULT_CATEGORIES)[number])) {
        setCategorySelect(res.category);
        setCustomCategory('');
      } else {
        setCategorySelect('__custom__');
        setCustomCategory(res.category);
      }
      setTitle(res.title);
      setUrl(res.url);
    } else {
      setEditing(null);
      setCategorySelect(defaultCategory);
      setCustomCategory('');
      setTitle('');
      setUrl('');
    }
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const category =
      categorySelect === '__custom__' ? customCategory.trim() : categorySelect;
    if (!category) {
      setFormError('Category is required.');
      return;
    }
    if (!title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!isValidUrl(url)) {
      setFormError('Enter a valid URL starting with http:// or https://.');
      return;
    }

    const payload: ResourceInput = {
      category,
      title: title.trim(),
      url: url.trim(),
    };

    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await updateResource(user.uid, editing.id, payload);
        toast.success('Resource updated.');
      } else {
        await addResource(user.uid, payload);
        toast.success('Custom resource added!');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save resource.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteResource(user.uid, deleteTarget.id);
      toast.info(`Removed "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete resource.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Resources Library' }]} />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              Resources Library
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-nb-ink-2">
            Curated learning resources for your AI Engineering journey.
          </p>
        </div>

        <MarkerButton
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => openModal()}
        >
          Add Resource
        </MarkerButton>
      </div>

      {/* Search bar matching DESIGN.md 7.8 */}
      <div className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nb-ink-2" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search resources..."
          aria-label="Search resources"
          className="min-h-[44px] w-full rounded-[10px] border border-nb-border bg-nb-paper py-2 pl-9 pr-3 text-sm text-nb-ink focus:border-nb-ink focus:outline-none focus:ring-2 focus:ring-nb-ink/15"
        />
      </div>

      {/* Category Index Cards (pastel tiles matching reference art) */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {grouped.map((g, i) => {
          const tint = (['rose', 'yellow', 'sage', 'sky', 'lavender', 'paper-2'] as const)[i % 6];
          const CatIcon = CATEGORY_ICONS[g.category] ?? BookOpen;
          return (
            <button
              key={g.category}
              type="button"
              onClick={() => setOpenGroups((prev) => ({ ...prev, [g.category]: true }))}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink"
            >
              <PaperCard tint={tint} padding="sm" className="h-full text-center transition-transform hover:-translate-y-0.5">
                <CatIcon className="mx-auto h-5 w-5 text-nb-ink" aria-hidden="true" />
                <div className="mt-1.5 font-heading text-xs font-bold text-nb-ink">{g.category}</div>
                <StickerBadge tone="neutral" className="mt-1">
                  {g.items.length} {g.items.length === 1 ? 'link' : 'links'}
                </StickerBadge>
              </PaperCard>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : (
        <StaggerGrid className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grouped.map((group) => {
            const accent = CATEGORY_ACCENTS[group.category] ?? 'red';
            const groupOpen = Boolean(openGroups[group.category]);
            return (
              <StaggerItem key={group.category} className="h-full">
              <Card accent={accent} hoverable radius="md" className="flex h-full flex-col justify-between gap-3">
                <div>
                  <button
                    type="button"
                    aria-expanded={groupOpen}
                    onClick={() =>
                      setOpenGroups((prev) => ({
                        ...prev,
                        [group.category]: !prev[group.category],
                      }))
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 border-b border-black/5 pb-2 text-left md:pointer-events-none md:min-h-0"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-brand-red" aria-hidden="true" />
                      <h2 className="font-display text-sm font-extrabold text-ink">
                        {group.category}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="default">{group.items.length}</Badge>
                      <ChevronDown
                        className={`h-4 w-4 text-ink-muted transition-transform md:hidden ${
                          groupOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  <div className={`${groupOpen ? 'mt-3 block' : 'hidden'} md:mt-3 md:block`}>
                  {group.items.length === 0 ? (
                    <p className="text-xs text-ink-muted">No links in this category yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {group.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-black/5 bg-poster-pink/45 px-3 py-1.5 text-sm sm:text-xs"
                        >
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] min-w-0 flex-1 items-center gap-1.5 font-bold text-ink hover:text-brand-red-deep hover:underline sm:min-h-[32px]"
                          >
                            <span className="truncate">{item.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          </a>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <TouchTarget
                              aria-label={`Edit ${item.title}`}
                              onClick={() => openModal(item)}
                              className="text-ink-muted hover:bg-white hover:text-ink sm:min-h-[32px] sm:min-w-[32px]"
                            >
                              <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </TouchTarget>
                            <TouchTarget
                              aria-label={`Delete ${item.title}`}
                              onClick={() => setDeleteTarget(item)}
                              className="text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-[32px] sm:min-w-[32px]"
                            >
                              <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                            </TouchTarget>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      openModal(
                        undefined,
                        DEFAULT_CATEGORIES.includes(
                          group.category as (typeof DEFAULT_CATEGORIES)[number]
                        )
                          ? group.category
                          : 'Java + DSA'
                      )
                    }
                    className="mt-3 inline-flex min-h-[44px] items-center text-xs font-bold text-brand-red-deep hover:underline sm:min-h-0 sm:text-[11px]"
                  >
                    + Add link to {group.category}
                  </button>
                  </div>
                </div>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      {/* Important Rules Poster Card */}
      <Card accent="gold" tinted radius="md" className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
          <h2 className="font-display text-base font-extrabold text-ink">
            5 Important Rules (Non-Negotiable)
          </h2>
        </div>
        <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {IMPORTANT_RULES.map((rule, idx) => (
            <li
              key={rule}
              className="flex items-start gap-2.5 rounded-xl border border-[#F8DC88] bg-white/85 px-3 py-2.5 text-xs font-bold text-ink"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-gold text-[11px] font-extrabold text-ink">
                {idx + 1}
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        size="sm"
        title={editing ? 'Edit Resource Link' : 'Add Custom Resource'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="resource-form" variant="primary" loading={saving}>
              {editing ? 'Save Link' : 'Add Link'}
            </Button>
          </>
        }
      >
        <form id="resource-form" onSubmit={handleSave} className="space-y-3.5">
          {formError && (
            <div className="rounded-xl border border-poster-border bg-month-1-tint px-3 py-2 text-xs font-semibold text-brand-red-deep">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="res-cat" className="mb-1 block text-xs font-bold text-ink">
              Category
            </label>
            <select
              id="res-cat"
              value={categorySelect}
              onChange={(e) => setCategorySelect(e.target.value)}
              className={INPUT_CLASS}
            >
              {DEFAULT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">+ Custom Category...</option>
            </select>
          </div>

          {categorySelect === '__custom__' && (
            <div>
              <label htmlFor="res-custom-cat" className="mb-1 block text-xs font-bold text-ink">
                Custom Category Name *
              </label>
              <input
                id="res-custom-cat"
                type="text"
                required
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g. Mock Interviews"
                className={INPUT_CLASS}
              />
            </div>
          )}

          <div>
            <label htmlFor="res-title" className="mb-1 block text-xs font-bold text-ink">
              Resource Title *
            </label>
            <input
              id="res-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FastAPI Official Tutorial"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="res-url" className="mb-1 block text-xs font-bold text-ink">
              URL *
            </label>
            <input
              id="res-url"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://fastapi.tiangolo.com/"
              className={INPUT_CLASS}
            />
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Delete Resource?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="primary" loading={deleting} onClick={handleDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Remove <strong className="text-ink">{deleteTarget?.title}</strong> from your resources?
        </p>
      </Modal>
    </AppShell>
  );
}
