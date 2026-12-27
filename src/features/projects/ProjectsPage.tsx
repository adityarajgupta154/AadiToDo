// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6YVZM3P6EM
import { useMemo, useState } from 'react';
import { ChevronDown, ExternalLink, Github, Globe, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  HandDrawnUnderline,
  InkProgressBar,
  MarkerButton,
  PaperCard,
  StickerBadge,
  WashiTape,
  type PaperTint,
} from '@/components/notebook';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Modal,
  ProgressBar,
  ProjectStickerIllustration,
  ScrollRow,
  Skeleton,
  StaggerGrid,
  StaggerItem,
  useToast,
} from '@/components/ui';
import { EMPTY_STATE_COPY } from '@/data/copy';
import { SEED_MONTHS } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import {
  useProjects,
  useRoadmapMetrics,
  useToggleProjectMilestone,
} from '@/hooks/useRoadmapData';
import {
  addProject,
  deleteProject,
  deriveProjectStatus,
  updateProject,
  updateProjectMilestones,
  type ProjectInput,
} from '@/lib/firestoreService';
import type { MonthNumber, ProjectDoc, ProjectStatus } from '@/types';
import { computeProjectProgress } from '@/utils/progress';
import { ProjectFormModal } from './components/ProjectFormModal';

const STATUS_BADGE: Record<ProjectStatus, 'default' | 'info' | 'success'> = {
  'Not Started': 'default',
  'In Progress': 'info',
  Done: 'success',
};

const TARGET_MONTHS = SEED_MONTHS.filter((m) => (m.projectTargetCount ?? 0) > 0);

function makeMilestoneId() {
  return `ms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

const SCRAPBOOK_TINTS: PaperTint[] = ['sky', 'rose', 'sage', 'yellow', 'lavender', 'paper-2'];
const TAPE_COLORS = ['yellow', 'rose', 'sage', 'sky', 'lavender'] as const;

export function ProjectsPage() {
  const { user } = useAuth();
  const { projects, loading } = useProjects();
  const { projectsByMonth } = useRoadmapMetrics();
  const toggleMilestone = useToggleProjectMilestone();
  const toast = useToast();

  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [defaultMonth, setDefaultMonth] = useState<MonthNumber>(2);
  const [editingProject, setEditingProject] = useState<ProjectDoc | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [quickMilestoneDrafts, setQuickMilestoneDrafts] = useState<Record<string, string>>({});
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'All') return projects;
    return projects.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  const handleSaveProject = async (input: ProjectInput) => {
    if (!user) return;
    if (editingProject) {
      await updateProject(user.uid, editingProject.id, input);
      toast.success('Project updated.');
    } else {
      await addProject(user.uid, input);
      toast.success('Project added!');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(user.uid, deleteTarget.id);
      toast.info(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete project.');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickAddMilestone = async (project: ProjectDoc) => {
    if (!user) return;
    const title = (quickMilestoneDrafts[project.id] ?? '').trim();
    if (!title) return;
    const nextMilestones = [
      ...project.milestones,
      { id: makeMilestoneId(), title, done: false },
    ];
    const nextStatus = deriveProjectStatus(nextMilestones, project.status);
    try {
      await updateProjectMilestones(user.uid, project.id, nextMilestones, nextStatus);
      setQuickMilestoneDrafts((prev) => ({ ...prev, [project.id]: '' }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add milestone.');
    }
  };

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'Projects' }]} />

      {/* Header — "Projects Workshop" matching DESIGN.md 7.5 */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              Projects Workshop
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-nb-ink-2">
            Build, track and ship real-world projects for your portfolio.
          </p>
        </div>

        <MarkerButton
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            setEditingProject(null);
            setDefaultMonth(2);
            setFormOpen(true);
          }}
        >
          Add Project
        </MarkerButton>
      </div>

      {/* Month-wise Project Targets (ScrollRow mobile -> grid desktop) */}
      <div className="sm:hidden">
        <ScrollRow ariaLabel="Monthly project targets">
          {TARGET_MONTHS.map((m) => {
            const target = m.projectTargetCount ?? 1;
            const counts = projectsByMonth[m.month] ?? { done: 0, total: 0 };
            const pct = Math.min(100, Math.round((counts.done / target) * 100));
            return (
              <Card
                key={m.month}
                accent={`month${m.month}`}
                tinted
                radius="md"
                padding="sm"
                className="w-[72vw] max-w-[250px] shrink-0 snap-start"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-xs font-extrabold text-ink">
                    {m.emoji} {m.title}
                  </span>
                  <Badge month={m.month}>
                    {counts.done}/{target}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-[11px] font-medium text-ink-muted" title={m.targetText}>
                  {m.targetText}
                </p>
                <ProgressBar
                  value={pct}
                  variant="month"
                  month={m.month}
                  size="sm"
                  className="mt-2"
                />
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setDefaultMonth(m.month);
                    setFormOpen(true);
                  }}
                  className="mt-1 inline-flex min-h-[44px] items-center px-1 text-xs font-bold text-brand-red-deep hover:underline sm:min-h-0"
                >
                  + Add M{m.month} build
                </button>
              </Card>
            );
          })}
        </ScrollRow>
      </div>

      <div className="hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-5">
        {TARGET_MONTHS.map((m) => {
          const target = m.projectTargetCount ?? 1;
          const counts = projectsByMonth[m.month] ?? { done: 0, total: 0 };
          const pct = Math.min(100, Math.round((counts.done / target) * 100));

          return (
            <Card key={m.month} accent={`month${m.month}`} tinted radius="md" padding="sm">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-display text-xs font-extrabold text-ink">
                  {m.emoji} {m.title}
                </span>
                <Badge month={m.month}>
                  {counts.done}/{target}
                </Badge>
              </div>
              <p className="mt-1 truncate text-[11px] font-medium text-ink-muted" title={m.targetText}>
                {m.targetText}
              </p>
              <ProgressBar
                value={pct}
                variant="month"
                month={m.month}
                size="sm"
                className="mt-2"
              />
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setDefaultMonth(m.month);
                  setFormOpen(true);
                }}
                className="mt-1 inline-flex min-h-[44px] items-center text-xs font-bold text-brand-red-deep hover:underline sm:min-h-0 sm:text-[10.5px]"
              >
                + Add M{m.month} build
              </button>
            </Card>
          );
        })}
      </div>

      {/* Status Filter Tabs */}
      <div className="no-scrollbar mt-5 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {(['All', 'Not Started', 'In Progress', 'Done'] as const).map((tab) => {
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`min-h-[44px] shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1.5 ${
                active
                  ? 'bg-ribbon-red text-white shadow-sm'
                  : 'border border-poster-border/60 bg-white text-ink-muted hover:text-ink'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Project Cards */}
      {loading ? (
        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            illustration="projects"
            title={EMPTY_STATE_COPY.projects.title}
            description={EMPTY_STATE_COPY.projects.description}
            actionLabel="Add Project"
            onAction={() => {
              setEditingProject(null);
              setDefaultMonth(2);
              setFormOpen(true);
            }}
          />
        </div>
      ) : (
        <StaggerGrid className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project, idx) => {
            const prog = computeProjectProgress(project);
            const msOpen = Boolean(expandedMilestones[project.id]);
            const tint = SCRAPBOOK_TINTS[idx % SCRAPBOOK_TINTS.length];
            const tapeColor = TAPE_COLORS[idx % TAPE_COLORS.length];
            return (
              <StaggerItem key={project.id} className="h-full">
              <PaperCard
                tint="paper"
                hero
                padding="md"
                className="relative flex h-full flex-col justify-between gap-4 pt-5"
              >
                <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2">
                  <WashiTape color={tapeColor} />
                </span>
                <div>
                  {/* Scrapbook Cover Header with Pastel Tint */}
                  <div className={`mb-3 flex items-center justify-between rounded-[10px] border border-nb-line p-3 ${
                    tint === 'sky' ? 'bg-[var(--tint-sky)]' :
                    tint === 'rose' ? 'bg-[var(--tint-rose)]' :
                    tint === 'sage' ? 'bg-[var(--tint-sage)]' :
                    tint === 'yellow' ? 'bg-[var(--tint-yellow)]' :
                    tint === 'lavender' ? 'bg-[var(--tint-lavender)]' : 'bg-nb-paper-2'
                  }`}>
                    <ProjectStickerIllustration size={44} />
                    <div className="flex flex-col items-end gap-1">
                      <StickerBadge tone="neutral">Month {project.month}</StickerBadge>
                      <Badge variant={STATUS_BADGE[project.status]}>{project.status}</Badge>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-heading text-base font-bold leading-snug text-nb-ink">
                        {project.name}
                      </h2>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-nb-ink-2">
                          {prog.done}/{prog.total} milestones ({prog.percent}%)
                        </span>
                      </div>
                      <InkProgressBar value={prog.percent} className="mt-1.5 h-2" />
                    </div>
                  </div>

                  {project.description && (
                    <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
                      {project.description}
                    </p>
                  )}

                  {/* Tech Stack */}
                  {project.techUsed.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {project.techUsed.map((tech) => (
                        <Badge key={tech} variant="default">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Stacked Links */}
                  <div className="mt-3 grid grid-cols-1 gap-2 xs:grid-cols-2">
                    {project.githubLink ? (
                      <a
                        href={project.githubLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-ink hover:border-poster-border hover:bg-month-1-tint sm:min-h-[34px]"
                      >
                        <Github className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>GitHub</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-dashed border-gray-200 px-3 py-1.5 text-[11px] text-ink-muted sm:min-h-[34px]">
                        <Github className="h-3.5 w-3.5" aria-hidden="true" />
                        No GitHub link
                      </span>
                    )}

                    {project.liveLink ? (
                      <a
                        href={project.liveLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#B7E4BC] bg-month-5-tint px-3 py-1.5 text-xs font-semibold text-[#153620] hover:brightness-95 sm:min-h-[34px]"
                      >
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Live Demo</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-dashed border-gray-200 px-3 py-1.5 text-[11px] text-ink-muted sm:min-h-[34px]">
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        No live link
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <ProgressBar
                      value={prog.percent}
                      variant="month"
                      month={project.month}
                      size="md"
                      showLabel
                      label={`Milestones (${prog.done}/${prog.total})`}
                    />
                  </div>

                  {/* Milestones Checklist (Accordion on mobile < md) */}
                  <div className="mt-3 rounded-xl border border-black/5 bg-poster-pink/35 p-3">
                    <button
                      type="button"
                      aria-expanded={msOpen}
                      onClick={() =>
                        setExpandedMilestones((prev) => ({
                          ...prev,
                          [project.id]: !prev[project.id],
                        }))
                      }
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-xs font-extrabold text-ink md:pointer-events-none md:min-h-0"
                    >
                      <span>
                        Milestones ({prog.done}/{prog.total})
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-ink-muted transition-transform md:hidden ${
                          msOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <div className={`${msOpen ? 'mt-2.5 block' : 'hidden'} space-y-2 md:mt-2 md:block`}>
                      {project.milestones.length === 0 ? (
                        <p className="text-xs text-ink-muted">
                          No milestones yet. Add one below!
                        </p>
                      ) : (
                        project.milestones.map((ms) => (
                          <Checkbox
                            key={ms.id}
                            size="lg"
                            month={project.month}
                            checked={ms.done}
                            onChange={(checked) => void toggleMilestone(project, ms.id, checked)}
                            label={ms.title}
                            className="w-full text-sm"
                          />
                        ))
                      )}

                      {/* Quick Add Milestone */}
                      <div className="flex gap-1.5 pt-1">
                        <input
                          type="text"
                          aria-label={`Quick add milestone for ${project.name}`}
                          value={quickMilestoneDrafts[project.id] ?? ''}
                          onChange={(e) =>
                            setQuickMilestoneDrafts((prev) => ({
                              ...prev,
                              [project.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleQuickAddMilestone(project);
                            }
                          }}
                          placeholder="+ Quick add milestone..."
                          className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-poster-border/60 bg-white px-3 py-1.5 text-base text-ink focus:border-brand-red focus:outline-none sm:min-h-[34px] sm:text-xs"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickAddMilestone(project)}
                          className="min-h-[44px] sm:min-h-[34px]"
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center justify-end gap-2 border-t border-black/5 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingProject(project);
                      setFormOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-brand-red-deep" />}
                    onClick={() => setDeleteTarget(project)}
                  >
                    Delete
                  </Button>
                </div>
                </PaperCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
        initialProject={editingProject}
        defaultMonth={defaultMonth}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Delete Project?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="primary" loading={deleting} onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Are you sure you want to delete{' '}
          <strong className="text-ink">{deleteTarget?.name}</strong> and its milestones?
        </p>
      </Modal>
    </AppShell>
  );
}
