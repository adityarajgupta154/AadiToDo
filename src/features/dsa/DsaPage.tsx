// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XK4PV7D7KU
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Compass,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  HandDrawnUnderline,
  InkProgressBar,
  MarkerButton,
  PaperCard,
  StickyNote,
} from '@/components/notebook';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  DifficultyIllustration,
  EmptyState,
  FlipCard3D,
  Modal,
  ResponsiveTable,
  ScrollRow,
  Skeleton,
  TouchTarget,
  useToast,
  type ResponsiveColumn,
} from '@/components/ui';
import { EMPTY_STATE_COPY } from '@/data/copy';
import { WEEK_DSA_TOPICS } from '@/data/dailyBriefing';
import { SEED_MONTHS, SEED_WEEKS } from '@/data/roadmapMeta';
import { useAuth } from '@/features/auth/useAuth';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import {
  addLeetCodeQuestion,
  bulkUpdateLeetCodeStatus,
  deleteLeetCodeQuestion,
  updateLeetCodeQuestion,
  type LeetCodeInput,
} from '@/lib/firestoreService';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { Difficulty, DsaStatus, LeetCodeQuestionDoc, MonthNumber } from '@/types';
import { DsaFormModal } from './components/DsaFormModal';
import { ReviseTodayDeck } from './components/ReviseTodayDeck';
import {
  DIFFICULTY_BADGE,
  downloadDsaCsv,
  DSA_STATUS_BADGE,
  DSA_TOPIC_TAGS,
} from './dsaConstants';

type SortOption =
  | 'date-desc'
  | 'date-asc'
  | 'diff-desc'
  | 'diff-asc'
  | 'number-asc'
  | 'time-desc'
  | 'title-asc';

const DIFF_RANK: Record<Difficulty, number> = { Easy: 1, Medium: 2, Hard: 3 };
const WEEK_TO_MONTH = new Map(SEED_WEEKS.map((w) => [w.id, w.month]));

const FILTER_SELECT_CLASS =
  'min-h-[44px] rounded-xl border border-poster-border bg-white px-3 py-2 text-base font-semibold text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:min-h-[38px] sm:py-1.5 sm:text-xs';

export function DsaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { questions, loading } = useLeetCode();
  const { currentWeekIndex, dsaSummary } = useRoadmapMetrics();
  const openPracticeFinder = useRoadmapStore((s) => s.openPracticeFinder);
  const toast = useToast();

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(() => searchParams.get('new') === '1');
  const [editingQuestion, setEditingQuestion] = useState<LeetCodeQuestionDoc | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LeetCodeQuestionDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  // Search, Filters, Sort
  const paramTopic = searchParams.get('topic') ?? '';
  const openNewParam = searchParams.get('new') === '1';
  const [search, setSearch] = useState(paramTopic);
  const [prevParamTopic, setPrevParamTopic] = useState(paramTopic);
  if (paramTopic !== prevParamTopic) {
    setPrevParamTopic(paramTopic);
    if (paramTopic) setSearch(paramTopic);
  }
  const [prevOpenNew, setPrevOpenNew] = useState(openNewParam);
  if (openNewParam !== prevOpenNew) {
    setPrevOpenNew(openNewParam);
    if (openNewParam) {
      setEditingQuestion(null);
      setFormOpen(true);
    }
  }

  useEffect(() => {
    if (!openNewParam) return;
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [openNewParam, searchParams, setSearchParams]);

  const [diffFilter, setDiffFilter] = useState<'All' | Difficulty>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | DsaStatus>('All');
  const [tagFilter, setTagFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState<'All' | MonthNumber>('All');
  const [weekFilter, setWeekFilter] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  // Mobile Filter BottomSheet draft state
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftDiff, setDraftDiff] = useState<'All' | Difficulty>('All');
  const [draftStatus, setDraftStatus] = useState<'All' | DsaStatus>('All');
  const [draftTag, setDraftTag] = useState('All');
  const [draftMonth, setDraftMonth] = useState<'All' | MonthNumber>('All');
  const [draftWeek, setDraftWeek] = useState('All');

  // Mobile Revisit Queue collapsible + expandable question cards + 3D flashcard flips
  const [revisitOpen, setRevisitOpen] = useState(true);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [flippedRevisit, setFlippedRevisit] = useState<Record<string, boolean>>({});

  const openFiltersSheet = () => {
    setDraftDiff(diffFilter);
    setDraftStatus(statusFilter);
    setDraftTag(tagFilter);
    setDraftMonth(monthFilter);
    setDraftWeek(weekFilter);
    setFilterSheetOpen(true);
  };

  const applyFilterSheet = () => {
    setDiffFilter(draftDiff);
    setStatusFilter(draftStatus);
    setTagFilter(draftTag);
    setMonthFilter(draftMonth);
    setWeekFilter(draftWeek);
    setFilterSheetOpen(false);
  };

  const resetDraftFilters = () => {
    setDraftDiff('All');
    setDraftStatus('All');
    setDraftTag('All');
    setDraftMonth('All');
    setDraftWeek('All');
  };

  const revisitQueue = useMemo(
    () => questions.filter((q) => q.status === 'Revisit' || q.status === 'Stuck'),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    const list = questions.filter((item) => {
      if (diffFilter !== 'All' && item.difficulty !== diffFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (tagFilter !== 'All' && !item.topicTags.includes(tagFilter)) return false;
      if (weekFilter !== 'All' && item.weekId !== weekFilter) return false;
      if (monthFilter !== 'All' && WEEK_TO_MONTH.get(item.weekId) !== monthFilter) {
        return false;
      }
      if (qLower) {
        const hay = [
          item.title,
          item.number ? `#${item.number}` : '',
          item.approachNotes,
          ...item.topicTags,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.solvedAt.localeCompare(b.solvedAt);
        case 'diff-desc':
          return DIFF_RANK[b.difficulty] - DIFF_RANK[a.difficulty];
        case 'diff-asc':
          return DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty];
        case 'number-asc':
          return (a.number ?? 999999) - (b.number ?? 999999);
        case 'time-desc':
          return b.timeTakenMin - a.timeTakenMin;
        case 'title-asc':
          return a.title.localeCompare(b.title);
        case 'date-desc':
        default:
          return b.solvedAt.localeCompare(a.solvedAt);
      }
    });
  }, [questions, search, diffFilter, statusFilter, tagFilter, weekFilter, monthFilter, sortBy]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (diffFilter !== 'All') {
      chips.push({ key: 'diff', label: `Difficulty: ${diffFilter}`, clear: () => setDiffFilter('All') });
    }
    if (statusFilter !== 'All') {
      chips.push({ key: 'status', label: `Status: ${statusFilter}`, clear: () => setStatusFilter('All') });
    }
    if (tagFilter !== 'All') {
      chips.push({ key: 'tag', label: `Tag: ${tagFilter}`, clear: () => setTagFilter('All') });
    }
    if (monthFilter !== 'All') {
      chips.push({
        key: 'month',
        label: `Month ${monthFilter}`,
        clear: () => setMonthFilter('All'),
      });
    }
    if (weekFilter !== 'All') {
      chips.push({
        key: 'week',
        label: `Week: ${weekFilter.toUpperCase()}`,
        clear: () => setWeekFilter('All'),
      });
    }
    return chips;
  }, [diffFilter, statusFilter, tagFilter, monthFilter, weekFilter]);

  const hasActiveFilters = Boolean(search.trim()) || activeFilterChips.length > 0;

  const clearFilters = () => {
    setSearch('');
    setDiffFilter('All');
    setStatusFilter('All');
    setTagFilter('All');
    setMonthFilter('All');
    setWeekFilter('All');
  };

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const toggleSelectAllFiltered = () => {
    const visibleIds = filteredQuestions.map((q) => q.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : visibleIds);
  };

  const handleSaveQuestion = async (input: LeetCodeInput) => {
    if (!user) return;
    if (editingQuestion) {
      await updateLeetCodeQuestion(user.uid, editingQuestion.id, input);
      toast.success('Question updated.');
    } else {
      await addLeetCodeQuestion(user.uid, input);
      toast.success('Question added to DSA tracker!');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteLeetCodeQuestion(user.uid, deleteTarget.id);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      toast.info(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete question.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkStatus = async (nextStatus: DsaStatus, ids = selectedIds) => {
    if (!user || ids.length === 0) return;
    setBulkSaving(true);
    try {
      await bulkUpdateLeetCodeStatus(user.uid, ids, nextStatus);
      toast.success(`Updated ${ids.length} question(s) to ${nextStatus}.`);
      setSelectedIds([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk update failed.');
    } finally {
      setBulkSaving(false);
    }
  };

  const openEditQuestion = useCallback((q: LeetCodeQuestionDoc) => {
    setEditingQuestion(q);
    setFormOpen(true);
  }, []);

  const openDeleteQuestion = useCallback((q: LeetCodeQuestionDoc) => {
    setDeleteTarget(q);
  }, []);

  const tableColumns = useMemo<ResponsiveColumn<LeetCodeQuestionDoc>[]>(
    () => [
      {
        key: 'select',
        header: '✓',
        cell: (q) => (
          <input
            type="checkbox"
            aria-label={`Select ${q.title}`}
            checked={selectedIds.includes(q.id)}
            onChange={() => toggleSelect(q.id)}
            className="h-4 w-4 rounded border-gray-300 text-brand-red focus:ring-brand-red"
          />
        ),
      },
      {
        key: 'question',
        header: 'Question',
        cell: (q) => (
          <div className="max-w-[240px]">
            <div className="flex items-center gap-1.5 font-bold text-ink">
              <span>
                {q.number ? `#${q.number} ` : ''}
                {q.title}
              </span>
              {q.link && (
                <a
                  href={q.link}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${q.title} on LeetCode`}
                  className="text-brand-red hover:text-brand-red-deep"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            {q.approachNotes && (
              <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">{q.approachNotes}</p>
            )}
          </div>
        ),
      },
      {
        key: 'difficulty',
        header: 'Diff',
        cell: (q) => (
          <Badge variant={DIFFICULTY_BADGE[q.difficulty]}>
            <DifficultyIllustration difficulty={q.difficulty} size={16} />
            {q.difficulty}
          </Badge>
        ),
      },
      {
        key: 'tags',
        header: 'Tags',
        cell: (q) => (
          <div className="flex max-w-[170px] flex-wrap gap-1">
            {q.topicTags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="default">
                {tag}
              </Badge>
            ))}
            {q.topicTags.length > 3 && <Badge variant="info">+{q.topicTags.length - 3}</Badge>}
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        cell: (q) => <Badge variant={DSA_STATUS_BADGE[q.status]}>{q.status}</Badge>,
      },
      {
        key: 'stats',
        header: 'Stats',
        cell: (q) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-ink-muted">
            {q.attempts} att · {q.timeTakenMin}m
          </span>
        ),
      },
      {
        key: 'complexity',
        header: 'Complexity',
        cell: (q) => <span className="font-mono text-xs text-ink">{q.complexity || '—'}</span>,
      },
      {
        key: 'week',
        header: 'Week',
        cell: (q) => {
          const weekNum = Number(q.weekId.replace('w', '')) || 1;
          return (
            <Link to={`/week/${weekNum}`} className="text-xs font-bold text-brand-red-deep hover:underline">
              W{weekNum}
            </Link>
          );
        },
      },
      {
        key: 'solved',
        header: 'Solved',
        cell: (q) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-ink-muted">
            {q.solvedAt || '—'}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        cell: (q) => (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-label={`Edit ${q.title}`}
              onClick={() => openEditQuestion(q)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-ink-muted hover:bg-gray-100 hover:text-ink sm:min-h-0 sm:min-w-0"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${q.title}`}
              onClick={() => openDeleteQuestion(q)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg p-1.5 text-ink-muted hover:bg-month-1-tint hover:text-brand-red-deep sm:min-h-0 sm:min-w-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [selectedIds, toggleSelect, openEditQuestion, openDeleteQuestion]
  );

  const topicIndexCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of questions) {
      for (const tag of q.topicTags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [questions]);

  return (
    <AppShell>
      <Breadcrumbs items={[{ label: 'DSA Journal' }]} />

      {/* Title + 3 Sticky Counters (Solved / Revisit / Stuck) matching DESIGN.md 7.3 */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            <span className="relative inline-block">
              DSA Journal
              <HandDrawnUnderline color="var(--marker-red)" className="mt-0.5" />
            </span>
          </h1>
          <p className="mt-2 text-sm text-nb-ink-2">
            Track, solve and revise DSA problems systematically.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <MarkerButton
              variant="highlighter"
              size="sm"
              leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                openPracticeFinder(
                  tagFilter !== 'All'
                    ? tagFilter
                    : WEEK_DSA_TOPICS[`w${currentWeekIndex}`] ?? 'Array'
                )
              }
            >
              Practice Finder
            </MarkerButton>
            <MarkerButton
              variant="secondary"
              size="sm"
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
              disabled={filteredQuestions.length === 0}
              onClick={() => downloadDsaCsv(filteredQuestions)}
            >
              Export CSV
            </MarkerButton>
            <MarkerButton
              variant="primary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => {
                setEditingQuestion(null);
                setFormOpen(true);
              }}
            >
              Log Question
            </MarkerButton>
          </div>
        </div>

        {/* Three Sticky Notes: Solved / Revisit / Stuck (real counts!) */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-[340px] lg:shrink-0">
          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Solved' ? 'All' : 'Solved')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink"
          >
            <StickyNote
              tint="sage"
              tilt={-1}
              className={`px-3 py-2 text-center transition-transform hover:-translate-y-0.5 ${
                statusFilter === 'Solved' ? 'ring-2 ring-nb-ink/70' : ''
              }`}
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-nb-ink-2">
                Solved
              </div>
              <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
                {dsaSummary.totalSolved}
              </div>
            </StickyNote>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Revisit' ? 'All' : 'Revisit')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink"
          >
            <StickyNote
              tint="sticky"
              tilt={1}
              className={`px-3 py-2 text-center transition-transform hover:-translate-y-0.5 ${
                statusFilter === 'Revisit' ? 'ring-2 ring-nb-ink/70' : ''
              }`}
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-nb-ink-2">
                Revisit
              </div>
              <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
                {dsaSummary.revisitCount}
              </div>
            </StickyNote>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'Stuck' ? 'All' : 'Stuck')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nb-ink"
          >
            <StickyNote
              tint="rose"
              tilt={-1}
              className={`px-3 py-2 text-center transition-transform hover:-translate-y-0.5 ${
                statusFilter === 'Stuck' ? 'ring-2 ring-nb-ink/70' : ''
              }`}
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-nb-ink-2">
                Stuck
              </div>
              <div className="font-hand text-3xl font-bold leading-none text-nb-ink">
                {dsaSummary.stuckCount}
              </div>
            </StickyNote>
          </button>
        </div>
      </div>

      {/* Month Target Bars */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {dsaSummary.milestones.map((m) => (
          <PaperCard key={m.month} tint="paper" padding="sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-heading font-bold text-nb-ink">{m.label}</span>
              <span className="font-mono font-semibold tabular-nums text-nb-ink-2">
                {m.solved}/{m.targetMax}
              </span>
            </div>
            <InkProgressBar value={m.percent} className="mt-2 h-2" />
            <p className="mt-1 font-mono text-[10px] text-nb-ink-2">
              Target min: {m.targetMin} Qs ({m.percent}%)
            </p>
          </PaperCard>
        ))}
      </div>

      {/* Spaced Repetition Revise Today Deck */}
      <ReviseTodayDeck questions={questions} />

      {/* Collapsible Status Summary + Horizontal Snap Revisit Queue */}
      <Card accent="red" radius="md" className="mt-5">
        <button
          type="button"
          onClick={() => setRevisitOpen((v) => !v)}
          aria-expanded={revisitOpen}
          className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-brand-red" aria-hidden="true" />
            <h2 className="font-display text-base font-extrabold text-ink">
              Revisit Queue ({revisitQueue.length})
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="success">Solved: {dsaSummary.totalSolved}</Badge>
              <Badge variant="warning">Revisit: {dsaSummary.revisitCount}</Badge>
              <Badge variant="danger">Stuck: {dsaSummary.stuckCount}</Badge>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                revisitOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </div>
        </button>

        {revisitOpen && (
          <div className="mt-3">
            {revisitQueue.length === 0 ? (
              <p className="text-sm text-ink-muted sm:text-xs">
                No Revisit or Stuck problems right now. Mark tricky questions as Revisit for Sunday
                revision!
              </p>
            ) : (
              <ScrollRow ariaLabel="Revisit and stuck DSA flashcards">
                {revisitQueue.map((q) => {
                  const flipped = Boolean(flippedRevisit[q.id]);
                  const toggleCard = () =>
                    setFlippedRevisit((prev) => ({ ...prev, [q.id]: !prev[q.id] }));

                  return (
                    <div
                      key={q.id}
                      className="w-[78vw] max-w-[268px] shrink-0 snap-start"
                    >
                      <FlipCard3D
                        flipped={flipped}
                        front={
                          <div className="flex min-h-[156px] flex-col justify-between gap-2 rounded-xl border border-[#F8DC88] bg-month-2-tint/60 p-3 text-xs">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant={DSA_STATUS_BADGE[q.status]}>{q.status}</Badge>
                                <Badge variant={DIFFICULTY_BADGE[q.difficulty]}>
                                  <DifficultyIllustration difficulty={q.difficulty} size={15} />
                                  {q.difficulty}
                                </Badge>
                              </div>
                              <div className="mt-1.5 font-bold text-ink">
                                {q.number ? `#${q.number} ` : ''}
                                {q.title}
                              </div>
                              <div className="mt-0.5 text-[11px] text-ink-muted">
                                {q.weekId.toUpperCase()} · {q.topicTags.slice(0, 3).join(', ') || 'General'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1">
                              <Button
                                size="sm"
                                variant="outline"
                                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                                onClick={toggleCard}
                                aria-label={`Flip flashcard for ${q.title}`}
                                className="min-h-[40px] flex-1 sm:min-h-[32px]"
                              >
                                Flip Hint
                              </Button>
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={bulkSaving}
                                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                onClick={() => void handleBulkStatus('Solved', [q.id])}
                                className="min-h-[40px] sm:min-h-[32px]"
                              >
                                Solved
                              </Button>
                            </div>
                          </div>
                        }
                        back={
                          <div className="flex min-h-[156px] flex-col justify-between gap-2 rounded-xl border border-brand-gold bg-white p-3 text-xs dark:bg-[#181d29]">
                            <div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-display text-[11px] font-extrabold text-brand-red-deep">
                                  Revision Flashcard
                                </span>
                                <button
                                  type="button"
                                  onClick={toggleCard}
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-poster-border px-2 text-[11px] font-bold text-ink"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Front
                                </button>
                              </div>
                              <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-ink-muted">
                                {q.approachNotes || `Review ${q.topicTags.join(', ') || 'pattern'} approach and dry-run edge cases before re-solving.`}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1">
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={bulkSaving}
                                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                                onClick={() => void handleBulkStatus('Solved', [q.id])}
                                className="min-h-[40px] flex-1 sm:min-h-[32px]"
                              >
                                Mark Solved
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingQuestion(q);
                                  setFormOpen(true);
                                }}
                                className="min-h-[40px] sm:min-h-[32px]"
                              >
                                Edit
                              </Button>
                            </div>
                          </div>
                        }
                      />
                    </div>
                  );
                })}
              </ScrollRow>
            )}
          </div>
        )}
      </Card>

      {/* Search + Sort + Filters Button (Mobile Sheet / Desktop Inline) + Table/Card List */}
      <Card accent="red" radius="md" className="mt-5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative w-full min-w-0 lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search DSA questions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, #number, tag, or notes..."
              className="min-h-[44px] w-full rounded-xl border border-poster-border bg-white py-2 pl-9 pr-3 text-base font-medium text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
            <Button
              type="button"
              variant={activeFilterChips.length > 0 ? 'primary' : 'outline'}
              size="md"
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              onClick={openFiltersSheet}
              className="min-h-[44px] lg:hidden"
            >
              Filters{activeFilterChips.length > 0 ? ` (${activeFilterChips.length})` : ''}
            </Button>

            {/* Desktop inline dropdowns */}
            <div className="hidden items-center gap-2 lg:flex">
              <select
                aria-label="Filter by difficulty"
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value as 'All' | Difficulty)}
                className={FILTER_SELECT_CLASS}
              >
                <option value="All">All Diffs</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | DsaStatus)}
                className={FILTER_SELECT_CLASS}
              >
                <option value="All">All Status</option>
                <option value="Solved">Solved</option>
                <option value="Revisit">Revisit</option>
                <option value="Stuck">Stuck</option>
              </select>

              <select
                aria-label="Filter by topic tag"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className={FILTER_SELECT_CLASS}
              >
                <option value="All">All Tags</option>
                {DSA_TOPIC_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by month"
                value={monthFilter}
                onChange={(e) =>
                  setMonthFilter(
                    e.target.value === 'All' ? 'All' : (Number(e.target.value) as MonthNumber)
                  )
                }
                className={FILTER_SELECT_CLASS}
              >
                <option value="All">All Months</option>
                {SEED_MONTHS.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by week"
                value={weekFilter}
                onChange={(e) => setWeekFilter(e.target.value)}
                className={FILTER_SELECT_CLASS}
              >
                <option value="All">All Weeks</option>
                {SEED_WEEKS.map((w) => (
                  <option key={w.id} value={w.id}>
                    W{w.index}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label="Sort questions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className={FILTER_SELECT_CLASS}
            >
              <option value="date-desc">Newest Solved</option>
              <option value="date-asc">Oldest Solved</option>
              <option value="diff-desc">Hardest First</option>
              <option value="diff-asc">Easiest First</option>
              <option value="number-asc">LeetCode #</option>
              <option value="time-desc">Time Taken</option>
              <option value="title-asc">Title A–Z</option>
            </select>
          </div>
        </div>

        {/* Active Filter Removable Chips */}
        {(activeFilterChips.length > 0 || hasActiveFilters) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-poster-border bg-month-1-tint px-3 py-1.5 text-xs font-bold text-brand-red-deep sm:min-h-[36px] sm:py-1"
              >
                <span>{chip.label}</span>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-[44px] items-center rounded-full px-3 text-xs font-bold text-ink-muted hover:text-ink sm:min-h-[36px] sm:px-2.5"
              >
                Reset all
              </button>
            )}
          </div>
        )}

        {/* Select-all + Bulk Action Bar */}
        {filteredQuestions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-3">
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-bold text-ink-muted sm:min-h-[36px]">
              <input
                type="checkbox"
                aria-label="Select all visible questions"
                checked={
                  filteredQuestions.length > 0 &&
                  filteredQuestions.every((q) => selectedIds.includes(q.id))
                }
                onChange={toggleSelectAllFiltered}
                className="h-4 w-4 rounded border-gray-300 text-brand-red focus:ring-brand-red"
              />
              <span>
                Select all ({filteredQuestions.length})
              </span>
            </label>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-brand-red-deep">
                  {selectedIds.length} selected:
                </span>
                <Button
                  size="sm"
                  variant="primary"
                  loading={bulkSaving}
                  onClick={() => void handleBulkStatus('Solved')}
                >
                  Solved
                </Button>
                <Button
                  size="sm"
                  variant="gold"
                  loading={bulkSaving}
                  onClick={() => void handleBulkStatus('Revisit')}
                >
                  Revisit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={bulkSaving}
                  onClick={() => void handleBulkStatus('Stuck')}
                >
                  Stuck
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Topic Index Card (desktop left column matching DESIGN.md 7.3) + Question List */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[200px_1fr]">
          <aside className="hidden lg:block" aria-label="Topic index">
            <PaperCard tint="paper-2" padding="sm" className="sticky top-20 max-h-[68vh] overflow-y-auto">
              <div className="mb-2 px-2 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-nb-ink-2">
                Topics
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setTagFilter('All')}
                  className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                    tagFilter === 'All'
                      ? 'bg-[var(--tint-yellow)] text-nb-ink'
                      : 'text-nb-ink-2 hover:bg-nb-paper hover:text-nb-ink'
                  }`}
                >
                  <span className="truncate">All Topics</span>
                  <span className="font-mono text-[10.5px] tabular-nums">{questions.length}</span>
                </button>
                {topicIndexCounts.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTagFilter(tagFilter === tag ? 'All' : tag)}
                    className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      tagFilter === tag
                        ? 'bg-[var(--tint-yellow)] font-semibold text-nb-ink'
                        : 'text-nb-ink-2 hover:bg-nb-paper hover:text-nb-ink'
                    }`}
                  >
                    <span className="truncate">{tag}</span>
                    <span className="font-mono text-[10.5px] tabular-nums">{count}</span>
                  </button>
                ))}
              </div>
            </PaperCard>
          </aside>

          <div className="min-w-0">
            {loading ? (
              <div className="space-y-2.5">
                <Skeleton variant="rect" className="h-14" />
                <Skeleton variant="rect" className="h-14" />
                <Skeleton variant="rect" className="h-14" />
              </div>
            ) : (
              <ResponsiveTable
                data={filteredQuestions}
              columns={tableColumns}
              keyExtractor={(q) => q.id}
              emptyState={
                <div className="py-4">
                  <EmptyState
                    illustration="dsa"
                    title={
                      questions.length === 0
                        ? EMPTY_STATE_COPY.dsa.title
                        : EMPTY_STATE_COPY.search.title
                    }
                    description={
                      questions.length === 0
                        ? EMPTY_STATE_COPY.dsa.description
                        : EMPTY_STATE_COPY.search.description
                    }
                    actionLabel={questions.length === 0 ? 'Log First Question' : 'Clear Filters'}
                    onAction={() => {
                      if (questions.length === 0) {
                        setEditingQuestion(null);
                        setFormOpen(true);
                      } else {
                        clearFilters();
                      }
                    }}
                  />
                </div>
              }
              renderMobileCard={(q) => {
                const isExpanded = Boolean(expandedCards[q.id]);
                const weekNum = Number(q.weekId.replace('w', '')) || 1;
                const extraTags = Math.max(0, q.topicTags.length - 3);

                return (
                  <div className="rounded-poster-sm border border-poster-border/75 bg-poster-pink/35 p-3.5 text-sm">
                    <div className="flex items-start gap-2">
                      <label className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${q.title}`}
                          checked={selectedIds.includes(q.id)}
                          onChange={() => toggleSelect(q.id)}
                          className="h-5 w-5 rounded border-gray-300 text-brand-red"
                        />
                      </label>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedCards((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="min-h-[44px] min-w-0 flex-1 py-1 text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-sm font-extrabold leading-snug text-ink [overflow-wrap:break-word]">
                            {q.number ? `#${q.number} ` : ''}
                            {q.title}
                          </span>
                          <ChevronDown
                            className={`mt-0.5 h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Badge variant={DIFFICULTY_BADGE[q.difficulty]}>
                            <DifficultyIllustration difficulty={q.difficulty} size={15} />
                            {q.difficulty}
                          </Badge>
                          <Badge variant={DSA_STATUS_BADGE[q.status]}>{q.status}</Badge>
                          {q.topicTags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="default">
                              {tag}
                            </Badge>
                          ))}
                          {extraTags > 0 && <Badge variant="info">+{extraTags}</Badge>}
                          <span className="ml-auto text-[11px] font-medium tabular-nums text-ink-muted">
                            {q.solvedAt || '—'}
                          </span>
                        </div>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-2.5 border-t border-black/5 pt-3 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums text-ink-muted">
                          <span>
                            Attempts: <strong className="text-ink">{q.attempts}</strong>
                          </span>
                          <span>
                            Time: <strong className="text-ink">{q.timeTakenMin}m</strong>
                          </span>
                          {q.complexity && (
                            <span className="font-mono text-ink">Complexity: {q.complexity}</span>
                          )}
                          <Link
                            to={`/week/${weekNum}`}
                            className="inline-flex min-h-[44px] items-center font-bold text-brand-red-deep hover:underline sm:min-h-0"
                          >
                            Week {weekNum} →
                          </Link>
                        </div>

                        {q.approachNotes && (
                          <p className="rounded-xl bg-white/85 p-2.5 text-xs leading-relaxed text-ink">
                            {q.approachNotes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          {q.link && (
                            <a
                              href={q.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-poster-border bg-white px-3 text-xs font-bold text-brand-red-deep"
                            >
                              <span>LeetCode</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => {
                              setEditingQuestion(q);
                              setFormOpen(true);
                            }}
                            className="min-h-[44px]"
                          >
                            Edit
                          </Button>
                          <TouchTarget
                            aria-label={`Delete ${q.title}`}
                            onClick={() => setDeleteTarget(q)}
                            className="ml-auto border border-poster-border/60 bg-white text-brand-red-deep"
                          >
                            <Trash2 className="h-4 w-4" />
                          </TouchTarget>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }}
            />
          )}
          </div>
        </div>
      </Card>

      {/* Mobile Filter BottomSheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter DSA Questions"
        description="Narrow by difficulty, status, tag, month, or week."
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={resetDraftFilters}
              className="min-h-[44px]"
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={applyFilterSheet}
              className="min-h-[44px] flex-1"
            >
              Apply Filters
            </Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label htmlFor="flt-diff" className="mb-1 block text-xs font-bold text-ink">
              Difficulty
            </label>
            <select
              id="flt-diff"
              value={draftDiff}
              onChange={(e) => setDraftDiff(e.target.value as 'All' | Difficulty)}
              className={`w-full ${FILTER_SELECT_CLASS}`}
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div>
            <label htmlFor="flt-status" className="mb-1 block text-xs font-bold text-ink">
              Status
            </label>
            <select
              id="flt-status"
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as 'All' | DsaStatus)}
              className={`w-full ${FILTER_SELECT_CLASS}`}
            >
              <option value="All">All Statuses</option>
              <option value="Solved">Solved</option>
              <option value="Revisit">Revisit</option>
              <option value="Stuck">Stuck</option>
            </select>
          </div>

          <div>
            <label htmlFor="flt-tag" className="mb-1 block text-xs font-bold text-ink">
              Topic Tag
            </label>
            <select
              id="flt-tag"
              value={draftTag}
              onChange={(e) => setDraftTag(e.target.value)}
              className={`w-full ${FILTER_SELECT_CLASS}`}
            >
              <option value="All">All Tags</option>
              {DSA_TOPIC_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="flt-month" className="mb-1 block text-xs font-bold text-ink">
                Month
              </label>
              <select
                id="flt-month"
                value={draftMonth}
                onChange={(e) =>
                  setDraftMonth(
                    e.target.value === 'All' ? 'All' : (Number(e.target.value) as MonthNumber)
                  )
                }
                className={`w-full ${FILTER_SELECT_CLASS}`}
              >
                <option value="All">All Months</option>
                {SEED_MONTHS.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="flt-week" className="mb-1 block text-xs font-bold text-ink">
                Week
              </label>
              <select
                id="flt-week"
                value={draftWeek}
                onChange={(e) => setDraftWeek(e.target.value)}
                className={`w-full ${FILTER_SELECT_CLASS}`}
              >
                <option value="All">All Weeks</option>
                {SEED_WEEKS.map((w) => (
                  <option key={w.id} value={w.id}>
                    W{w.index}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </BottomSheet>

      <DsaFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
        initialQuestion={editingQuestion}
        existingQuestions={questions}
        defaultWeekId={`w${currentWeekIndex}`}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        size="sm"
        title="Delete DSA Question?"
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
          Are you sure you want to remove{' '}
          <strong className="text-ink">{deleteTarget?.title}</strong> from your DSA tracker?
        </p>
      </Modal>
    </AppShell>
  );
}
