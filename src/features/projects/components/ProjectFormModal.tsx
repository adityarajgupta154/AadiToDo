// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AUKBOEOB2M
import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import type { ProjectInput } from '@/lib/firestoreService';
import type { MonthNumber, ProjectDoc, ProjectMilestone, ProjectStatus } from '@/types';

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: ProjectInput) => Promise<void>;
  initialProject?: ProjectDoc | null;
  defaultMonth?: MonthNumber;
}

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:text-sm';

function isValidOptionalUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function ProjectFormModal({
  open,
  onClose,
  onSave,
  initialProject,
  defaultMonth = 2,
}: ProjectFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [month, setMonth] = useState<MonthNumber>(defaultMonth);
  const [status, setStatus] = useState<ProjectStatus>('Not Started');
  const [techText, setTechText] = useState('');
  const [githubLink, setGithubLink] = useState('');
  const [liveLink, setLiveLink] = useState('');
  const [milestones, setMilestones] = useState<ProjectMilestone[]>([]);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const formSyncKey = open
    ? `open|${initialProject?.id ?? 'new'}|${defaultMonth}`
    : 'closed';
  const [prevFormSyncKey, setPrevFormSyncKey] = useState('');
  if (formSyncKey !== prevFormSyncKey) {
    setPrevFormSyncKey(formSyncKey);
    if (open) {
      setError('');
      setNewMilestoneTitle('');
      if (initialProject) {
        setName(initialProject.name);
        setDescription(initialProject.description);
        setMonth(initialProject.month);
        setStatus(initialProject.status);
        setTechText(initialProject.techUsed.join(', '));
        setGithubLink(initialProject.githubLink);
        setLiveLink(initialProject.liveLink);
        setMilestones(initialProject.milestones.map((m) => ({ ...m })));
      } else {
        setName('');
        setDescription('');
        setMonth(defaultMonth);
        setStatus('Not Started');
        setTechText('React, Python, FastAPI');
        setGithubLink('');
        setLiveLink('');
        setMilestones([
          { id: 'ms-default-1', title: 'Core implementation', done: false },
          { id: 'ms-default-2', title: 'Testing & deployment', done: false },
        ]);
      }
    }
  }

  const handleAddMilestone = () => {
    const trimmed = newMilestoneTitle.trim();
    if (!trimmed) return;
    setMilestones((prev) => [
      ...prev,
      { id: `ms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, done: false },
    ]);
    setNewMilestoneTitle('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    if (!isValidOptionalUrl(githubLink)) {
      setError('GitHub URL must start with http:// or https://.');
      return;
    }
    if (!isValidOptionalUrl(liveLink)) {
      setError('Live URL must start with http:// or https://.');
      return;
    }

    const techUsed = techText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanedMilestones = milestones
      .map((m) => ({ ...m, title: m.title.trim() }))
      .filter((m) => m.title.length > 0);

    setSaving(true);
    setError('');
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        month,
        status,
        techUsed,
        githubLink: githubLink.trim(),
        liveLink: liveLink.trim(),
        milestones: cleanedMilestones,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initialProject ? 'Edit Project' : 'Add Custom Project'}
      description="Track key AI/Full-Stack builds, tech stack, repository links, and milestones."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" variant="primary" loading={saving}>
            {initialProject ? 'Save Project' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-poster-border bg-month-1-tint px-3.5 py-2 text-xs font-semibold text-brand-red-deep">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="proj-name" className="mb-1 block text-xs font-bold text-ink">
            Project Name *
          </label>
          <input
            id="proj-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. AI Document Assistant (RAG + LLM)"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="proj-desc" className="mb-1 block text-xs font-bold text-ink">
            Description
          </label>
          <textarea
            id="proj-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What problem does this project solve?"
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="proj-month" className="mb-1 block text-xs font-bold text-ink">
              Related Month
            </label>
            <select
              id="proj-month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value) as MonthNumber)}
              className={INPUT_CLASS}
            >
              {SEED_MONTHS.map((m) => (
                <option key={m.month} value={m.month}>
                  {m.title} ({m.theme})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="proj-status" className="mb-1 block text-xs font-bold text-ink">
              Status
            </label>
            <select
              id="proj-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className={INPUT_CLASS}
            >
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
          </div>

          <div>
            <label htmlFor="proj-tech" className="mb-1 block text-xs font-bold text-ink">
              Tech Used (comma-separated)
            </label>
            <input
              id="proj-tech"
              type="text"
              value={techText}
              onChange={(e) => setTechText(e.target.value)}
              placeholder="Python, FastAPI, React"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="proj-github" className="mb-1 block text-xs font-bold text-ink">
              GitHub Link
            </label>
            <input
              id="proj-github"
              type="url"
              value={githubLink}
              onChange={(e) => setGithubLink(e.target.value)}
              placeholder="https://github.com/username/repo"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="proj-live" className="mb-1 block text-xs font-bold text-ink">
              Live URL
            </label>
            <input
              id="proj-live"
              type="url"
              value={liveLink}
              onChange={(e) => setLiveLink(e.target.value)}
              placeholder="https://my-ai-app.web.app"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Dynamic Milestones */}
        <div>
          <span className="mb-1.5 block text-xs font-bold text-ink">
            Milestones ({milestones.length})
          </span>
          <div className="space-y-2">
            {milestones.map((ms, idx) => (
              <div key={ms.id} className="flex items-center gap-2">
                <label className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center sm:min-h-0 sm:min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`Mark milestone ${idx + 1} done`}
                    checked={ms.done}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((item) =>
                          item.id === ms.id ? { ...item, done: e.target.checked } : item
                        )
                      )
                    }
                    className="h-4 w-4 rounded border-gray-300 text-brand-red"
                  />
                </label>
                <input
                  type="text"
                  value={ms.title}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((item) =>
                        item.id === ms.id ? { ...item, title: e.target.value } : item
                      )
                    )
                  }
                  className="min-h-[44px] flex-1 rounded-xl border border-gray-200 px-2.5 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-0 sm:py-1.5 sm:text-xs"
                />
                <button
                  type="button"
                  aria-label="Remove milestone"
                  onClick={() =>
                    setMilestones((prev) => prev.filter((item) => item.id !== ms.id))
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg p-1.5 text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-0 sm:min-w-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMilestone();
                }
              }}
              placeholder="Add new milestone..."
              className="min-h-[44px] flex-1 rounded-xl border border-poster-border px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-0 sm:py-1.5 sm:text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleAddMilestone}
            >
              Add
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
