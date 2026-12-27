// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-255HODXD75
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Code2,
  FolderPlus,
  Layers,
  Link2,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import {
  findDuplicateCustomAndOfficial,
  generateCustomId,
  getMyProblemsGroupId,
} from '@/data/a2z/customHelpers';
import {
  A2Z_PLATFORM_BY_ID,
  extractLeetCodeSlug,
  guessTitleFromUrl,
  MAX_BULK_ADD_ITEMS,
  normalizeAndValidateCustomUrl,
  parseBulkProblemLines,
  suggestTopicFromText,
  type A2zPlatformId,
  type BulkParsedLine,
} from '@/data/a2z/platforms';
import { A2Z_SHEET } from '@/data/a2z/sheet';
import type {
  A2zCustomDifficulty,
  A2zCustomItem,
  A2zCustomStatus,
  A2zItem,
} from '@/data/a2z/types';
import { useAuth } from '@/features/auth/useAuth';
import { DSA_TOPIC_TAGS } from '@/features/dsa/dsaConstants';
import { useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import { formatYmd } from '@/utils/dateYmd';
import { useA2zStore } from './a2zProgressStore';
import { useA2zCustomStore } from './a2zCustomStore';
import {
  addCustomA2zGroup,
  addExtraLinkToOfficialItem,
  bulkAddCustomA2zItems,
  saveCustomA2zItem,
  syncCustomA2zToTracker,
} from './useA2zCustomStore';
import { toggleA2zItemDone } from './useA2zStore';

const DRAFT_KEY = 'ai-roadmap-a2z-custom-draft-v1';

interface DraftShape {
  sectionId: string;
  groupId: string;
  url: string;
  title: string;
  level: A2zCustomDifficulty;
  status: A2zCustomStatus;
  solvedOn: string;
  attempts: number;
  timeTakenMin: number;
  tags: string[];
  timeComplexity: string;
  spaceComplexity: string;
  approach: string;
  notes: string;
  bookmarked: boolean;
}

function readDraft(): Partial<DraftShape> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<DraftShape>;
  } catch {
    return null;
  }
}

function writeDraft(draft: DraftShape | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) window.localStorage.removeItem(DRAFT_KEY);
    else window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function A2zAddProblemModal() {
  const open = useRoadmapStore((s) => s.a2zAddModalOpen);
  const preselect = useRoadmapStore((s) => s.a2zAddPreselect);
  const closeModal = useRoadmapStore((s) => s.closeA2zAddModal);

  if (!open) return null;
  return <A2zAddProblemModalInner preselect={preselect} onClose={closeModal} />;
}

function A2zAddProblemModalInner({
  preselect,
  onClose,
}: {
  preselect: ReturnType<typeof useRoadmapStore.getState>['a2zAddPreselect'];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const { currentWeekIndex } = useRoadmapMetrics();
  const settings = useA2zStore((s) => s.settings);
  const customBySection = useA2zCustomStore((s) => s.customBySection);

  const editItem: A2zCustomItem | null = useMemo(() => {
    if (!preselect?.editItemId || !preselect?.editSectionId) return null;
    return customBySection[preselect.editSectionId]?.items?.[preselect.editItemId] ?? null;
  }, [customBySection, preselect?.editItemId, preselect?.editSectionId]);

  const isEditMode = preselect?.mode === 'edit' && Boolean(editItem);
  const isMoveMode = preselect?.mode === 'move' && Boolean(editItem);
  const rememberLastTopic = settings?.rememberLastTopic !== false;

  const initialDraft = useMemo(() => (isEditMode || isMoveMode ? null : readDraft()), [isEditMode, isMoveMode]);

  const initialSectionId =
    editItem?.sectionId ||
    preselect?.sectionId ||
    (rememberLastTopic ? settings?.lastCustomSectionId : undefined) ||
    initialDraft?.sectionId ||
    A2Z_SHEET.sections[0]?.id ||
    'arrays';

  const initialGroupId =
    editItem?.groupId ||
    preselect?.groupId ||
    (rememberLastTopic && !preselect?.sectionId ? settings?.lastCustomGroupId : undefined) ||
    initialDraft?.groupId ||
    getMyProblemsGroupId(initialSectionId);

  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>(
    preselect?.mode === 'bulk' ? 'bulk' : 'single'
  );
  const [step, setStep] = useState<1 | 2>(
    isEditMode || (preselect?.sectionId && preselect?.groupId) ? 2 : 1
  );

  // Step 1: Topic Selection
  const [topicQuery, setTopicQuery] = useState('');
  const [sectionId, setSectionId] = useState(initialSectionId);
  const [groupId, setGroupId] = useState(initialGroupId);
  const [newGroupName, setNewGroupName] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [activeSecIdx, setActiveSecIdx] = useState(0);

  // Step 2: Problem Details
  const [url, setUrl] = useState(editItem?.url ?? preselect?.initialUrl ?? initialDraft?.url ?? '');
  const [title, setTitle] = useState(editItem?.title ?? initialDraft?.title ?? '');
  const [titleGuessed, setTitleGuessed] = useState(false);
  const [level, setLevel] = useState<A2zCustomDifficulty>(
    editItem?.level ?? settings?.defaultCustomDifficulty ?? initialDraft?.level ?? 'Easy'
  );
  const [status, setStatus] = useState<A2zCustomStatus>(
    editItem?.status ?? initialDraft?.status ?? 'solved'
  );
  const [solvedOn, setSolvedOn] = useState(
    editItem?.solvedOn ?? initialDraft?.solvedOn ?? formatYmd(new Date())
  );
  const [attempts, setAttempts] = useState(editItem?.attempts ?? initialDraft?.attempts ?? 1);
  const [timeTakenMin, setTimeTakenMin] = useState(
    editItem?.timeTakenMin ?? initialDraft?.timeTakenMin ?? 25
  );
  const [tags, setTags] = useState<string[]>(editItem?.tags ?? initialDraft?.tags ?? []);
  const [customTagInput, setCustomTagInput] = useState('');
  const [timeComplexity, setTimeComplexity] = useState(
    editItem?.timeComplexity ?? initialDraft?.timeComplexity ?? ''
  );
  const [spaceComplexity, setSpaceComplexity] = useState(
    editItem?.spaceComplexity ?? initialDraft?.spaceComplexity ?? ''
  );
  const [approach, setApproach] = useState(editItem?.approach ?? initialDraft?.approach ?? '');
  const [approachMono, setApproachMono] = useState(false);
  const [notes, setNotes] = useState(editItem?.notes ?? initialDraft?.notes ?? '');
  const [bookmarked, setBookmarked] = useState(
    editItem?.bookmarked ?? initialDraft?.bookmarked ?? false
  );
  const [alsoLogTracker, setAlsoLogTracker] = useState(
    settings?.autoLogMode === 'always' || Boolean(editItem?.loggedQuestionId)
  );
  const [includeExtras, setIncludeExtras] = useState(Boolean(settings?.includeExtrasInProgress));
  const [bypassDupWarning, setBypassDupWarning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Bulk add state
  const [bulkText, setBulkText] = useState('');
  const [bulkRows, setBulkRows] = useState<BulkParsedLine[]>([]);
  const [bulkTruncated, setBulkTruncated] = useState(0);
  const [bulkSaving, setBulkSaving] = useState(false);

  const modalRef = useRef<HTMLDivElement>(null);
  const triggerElRef = useRef<HTMLElement | null>(
    typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null
  );

  // Return focus to trigger on unmount
  useEffect(() => {
    const prev = triggerElRef.current;
    return () => {
      prev?.focus?.();
    };
  }, []);

  // ESC close & simple focus trap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Autosave draft in Single Add mode
  useEffect(() => {
    if (isEditMode || isMoveMode || activeTab !== 'single') return;
    writeDraft({
      sectionId,
      groupId,
      url,
      title,
      level,
      status,
      solvedOn,
      attempts,
      timeTakenMin,
      tags,
      timeComplexity,
      spaceComplexity,
      approach,
      notes,
      bookmarked,
    });
  }, [
    activeTab,
    approach,
    attempts,
    bookmarked,
    groupId,
    isEditMode,
    isMoveMode,
    level,
    notes,
    sectionId,
    solvedOn,
    spaceComplexity,
    status,
    tags,
    timeComplexity,
    timeTakenMin,
    title,
    url,
  ]);

  const filteredSections = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    if (!q) return A2Z_SHEET.sections;
    return A2Z_SHEET.sections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.groups.some((g) => g.title.toLowerCase().includes(q))
    );
  }, [topicQuery]);

  const selectedSection = useMemo(
    () => A2Z_SHEET.sections.find((s) => s.id === sectionId) ?? A2Z_SHEET.sections[0],
    [sectionId]
  );

  const customGroupsForSection = useMemo(
    () => Object.values(customBySection[selectedSection.id]?.groups ?? {}).sort((a, b) => a.order - b.order),
    [customBySection, selectedSection.id]
  );

  const selectedGroupLabel = useMemo(() => {
    if (groupId === getMyProblemsGroupId(selectedSection.id)) return 'My Problems';
    const official = selectedSection.groups.find((g) => g.id === groupId);
    if (official) return official.title;
    const custom = customGroupsForSection.find((g) => g.id === groupId);
    return custom?.name ?? 'My Problems';
  }, [customGroupsForSection, groupId, selectedSection]);

  const recentTopicChips = useMemo(() => {
    const chips: Array<{ sectionId: string; groupId: string; label: string }> = [];
    if (settings?.lastCustomSectionId) {
      const sec = A2Z_SHEET.sections.find((s) => s.id === settings.lastCustomSectionId);
      if (sec) {
        chips.push({
          sectionId: sec.id,
          groupId: settings.lastCustomGroupId || getMyProblemsGroupId(sec.id),
          label: `Last: ${sec.title}`,
        });
      }
    }
    for (const quick of ['arrays', 'binary-search', 'linked-list', 'dynamic-programming']) {
      const sec = A2Z_SHEET.sections.find((s) => s.slug === quick || s.id === quick);
      if (sec && !chips.some((c) => c.sectionId === sec.id)) {
        chips.push({
          sectionId: sec.id,
          groupId: getMyProblemsGroupId(sec.id),
          label: sec.title,
        });
      }
    }
    return chips.slice(0, 4);
  }, [settings]);

  const urlCheck = useMemo(
    () => (url.trim() ? normalizeAndValidateCustomUrl(url) : null),
    [url]
  );
  const detectedPlatform: A2zPlatformId = urlCheck?.valid
    ? urlCheck.platform
    : ((settings?.defaultCustomPlatform as A2zPlatformId) || 'other');
  const platformMeta = A2Z_PLATFORM_BY_ID[detectedPlatform] ?? A2Z_PLATFORM_BY_ID.other;

  const duplicateMatch = useMemo(() => {
    if (isMoveMode || (!url.trim() && !title.trim())) {
      return { customMatch: null, officialMatch: null };
    }
    return findDuplicateCustomAndOfficial(
      {
        url: url.trim(),
        title: title.trim(),
        excludeCustomId: editItem?.id,
      },
      A2Z_SHEET,
      customBySection
    );
  }, [customBySection, editItem?.id, isMoveMode, title, url]);

  const topicSuggestion = useMemo(
    () => suggestTopicFromText(`${title} ${url}`, tags, A2Z_SHEET.sections),
    [tags, title, url]
  );

  // Auto-detect URL platform & guess title on paste/blur
  const handleProcessUrl = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      const check = normalizeAndValidateCustomUrl(trimmed);
      if (!check.valid) return;
      setUrl(check.normalized);
      setBypassDupWarning(false);

      const lcSlug = extractLeetCodeSlug(check.normalized);
      if (lcSlug) {
        // Look up verified LeetCode dataset lazily (never fetched from network!)
        try {
          const { LEETCODE_PROBLEMS } = await import('@/data/leetcodeProblems');
          const lcMatch = LEETCODE_PROBLEMS.find((p) => p.slug?.toLowerCase() === lcSlug);
          if (lcMatch) {
            if (!title.trim()) {
              setTitle(lcMatch.title);
              setTitleGuessed(true);
            }
            if (!isEditMode && (lcMatch.difficulty === 'Easy' || lcMatch.difficulty === 'Medium' || lcMatch.difficulty === 'Hard')) {
              setLevel(lcMatch.difficulty);
            }
            return;
          }
        } catch {
          // fallback to slug prettifier below
        }
      }

      if (!title.trim()) {
        const guessed = guessTitleFromUrl(check.normalized);
        if (guessed) {
          setTitle(guessed);
          setTitleGuessed(true);
        }
      }
    },
    [isEditMode, title]
  );

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || creatingGroup) return;
    setCreatingGroup(true);
    try {
      const grp = await addCustomA2zGroup(user?.uid, selectedSection.id, newGroupName);
      setGroupId(grp.id);
      setNewGroupName('');
      toast.success(`Group "${grp.name}" ban gaya!`);
    } catch (err) {
      toast.error((err as Error).message || 'Group create nahi ho paaya.');
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleMarkOfficialDoneAndAttach = async (officialItem: A2zItem) => {
    setSaving(true);
    try {
      await toggleA2zItemDone(user?.uid, officialItem, true, toast.error);
      if (urlCheck?.valid && urlCheck.normalized) {
        await addExtraLinkToOfficialItem(user?.uid, officialItem.id, {
          url: urlCheck.normalized,
          platform: urlCheck.platform,
          label: `My ${platformMeta.shortLabel} solution`,
        });
      }
      writeDraft(null);
      toast.success(`"${officialItem.title}" done mark ho gaya aur link attach ho gaya!`);
      onClose();
    } catch (err) {
      setFormError((err as Error).message || 'Attach nahi ho paaya.');
    } finally {
      setSaving(false);
    }
  };

  const isSingleValid = useMemo(() => {
    if (!title.trim() || title.trim().length > 200) return false;
    if (url.trim() && !urlCheck?.valid) return false;
    return true;
  }, [title, url, urlCheck]);

  const handleSaveSingle = async (addAnother: boolean) => {
    if (isMoveMode && editItem) {
      setSaving(true);
      try {
        const { moveCustomA2zItemToTopic } = await import('./useA2zCustomStore');
        await moveCustomA2zItemToTopic(user?.uid, editItem, sectionId, groupId, toast.error);
        toast.success(`Moved "${editItem.title}" to ${selectedSection.title} · ${selectedGroupLabel}!`);
        onClose();
      } catch (err) {
        setFormError((err as Error).message || 'Move nahi ho paaya.');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!title.trim()) {
      setFormError('Title daalna zaroori hai bhai!');
      return;
    }
    if (url.trim() && !urlCheck?.valid) {
      setFormError(urlCheck?.reason || 'Valid https:// link daalo.');
      return;
    }
    if (
      !isEditMode &&
      !bypassDupWarning &&
      (duplicateMatch.customMatch || duplicateMatch.officialMatch)
    ) {
      setFormError('Upar duplicate warning check karo — "Save anyway" ya official link option chuno.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const { item, xpAwarded } = await saveCustomA2zItem(
        user?.uid,
        {
          id: editItem?.id,
          sectionId,
          groupId,
          title: title.trim(),
          url: urlCheck?.valid ? urlCheck.normalized : '',
          platform: urlCheck?.valid ? urlCheck.platform : (settings?.defaultCustomPlatform || 'other'),
          level,
          status,
          solvedOn: solvedOn || null,
          attempts,
          timeTakenMin,
          tags,
          approach,
          timeComplexity,
          spaceComplexity,
          notes,
          bookmarked,
          loggedQuestionId: editItem?.loggedQuestionId ?? null,
        },
        {
          onError: toast.error,
          rememberLastTopic,
          includeExtrasInProgress: includeExtras,
        }
      );

      if (alsoLogTracker && user?.uid) {
        await syncCustomA2zToTracker({
          uid: user.uid,
          item,
          weekId: `w${currentWeekIndex}`,
        });
      }

      if (isEditMode) {
        toast.success(`"${item.title}" update ho gaya!`);
      } else {
        toast.success(
          xpAwarded > 0
            ? `Question add ho gaya! +${xpAwarded} XP`
            : 'Question add ho gaya!'
        );
      }

      if (addAnother && !isEditMode) {
        setUrl('');
        setTitle('');
        setTitleGuessed(false);
        setApproach('');
        setNotes('');
        setTimeComplexity('');
        setSpaceComplexity('');
        setBypassDupWarning(false);
        setFormError(null);
        writeDraft(null);
      } else {
        writeDraft(null);
        onClose();
      }
    } catch (err) {
      setFormError((err as Error).message || 'Save nahi ho paaya, dubara try karo.');
    } finally {
      setSaving(false);
    }
  };

  const handleParseBulk = () => {
    const { entries, truncatedCount } = parseBulkProblemLines(bulkText);
    setBulkRows(entries);
    setBulkTruncated(truncatedCount);
  };

  const handleSaveBulk = async () => {
    const validEntries = bulkRows.filter((r) => r.valid && r.title.trim());
    if (validEntries.length === 0) return;
    setBulkSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const todayKey = formatYmd(new Date());
      const items: A2zCustomItem[] = validEntries.map((r, idx) => ({
        id: generateCustomId('cust'),
        title: r.title.trim().slice(0, 200),
        url: r.url,
        platform: r.platform,
        level: settings?.defaultCustomDifficulty ?? 'Easy',
        groupId,
        sectionId,
        status: 'solved',
        done: true,
        doneAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
        solvedOn: todayKey,
        attempts: 1,
        timeTakenMin: 20,
        tags: [],
        approach: '',
        timeComplexity: '',
        spaceComplexity: '',
        notes: '',
        bookmarked: false,
        loggedQuestionId: null,
        order: Date.now() % 10000 + idx,
      }));
      await bulkAddCustomA2zItems(user?.uid, items, toast.error);
      toast.success(`${items.length} questions "${selectedSection.title}" me add ho gaye!`);
      onClose();
    } catch (err) {
      toast.error((err as Error).message || 'Bulk save fail ho gaya.');
    } finally {
      setBulkSaving(false);
    }
  };

  const addTag = (rawTag: string) => {
    const clean = rawTag.trim().slice(0, 30);
    if (!clean || tags.includes(clean) || tags.length >= 10) return;
    setTags((prev) => [...prev, clean]);
    setCustomTagInput('');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#090D1A]/65 backdrop-blur-[2px] md:items-center md:p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={
          isMoveMode
            ? 'Move problem to another topic'
            : isEditMode
              ? 'Edit custom A2Z problem'
              : 'Add my DSA problem to A2Z Sheet'
        }
        data-testid="a2z-add-modal"
        className="flex h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] border-[1.25px] border-nb-ink/85 bg-nb-paper notebook-shadow md:h-auto md:max-h-[90dvh] md:rounded-[14px]"
      >
        {/* Header */}
        <header className="shrink-0 border-b border-nb-line bg-nb-paper-2 px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-bold text-nb-ink sm:text-xl">
                {isMoveMode
                  ? `Move: ${editItem?.title}`
                  : isEditMode
                    ? 'Edit My Problem'
                    : 'Add My DSA Problem'}
              </h2>
              <p className="truncate text-xs font-medium text-nb-ink-2">
                {isMoveMode
                  ? 'Pick the new section & group'
                  : `Topic: ${selectedSection.title} · ${selectedGroupLabel}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              data-testid="a2z-add-close"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-nb-border bg-nb-paper text-nb-ink hover:bg-nb-paper-2"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {!isEditMode && !isMoveMode && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border-2 border-[#1F2430]/15 bg-white p-0.5 dark:border-white/15 dark:bg-[#0D1322]">
                <button
                  type="button"
                  onClick={() => setActiveTab('single')}
                  data-testid="a2z-tab-single"
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-extrabold transition-colors ${
                    activeTab === 'single'
                      ? 'bg-brand-red text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Single Add
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bulk')}
                  data-testid="a2z-tab-bulk"
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-extrabold transition-colors ${
                    activeTab === 'bulk'
                      ? 'bg-brand-red text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Layers className="mr-1 inline h-3.5 w-3.5" />
                  Bulk Add
                </button>
              </div>

              {activeTab === 'single' && (
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className={`rounded-full px-2.5 py-1 ${
                      step === 1
                        ? 'bg-brand-gold text-[#1F2430]'
                        : 'bg-black/5 text-ink-muted dark:bg-white/10'
                    }`}
                  >
                    1. Topic
                  </button>
                  <span className="text-ink-muted">→</span>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className={`rounded-full px-2.5 py-1 ${
                      step === 2
                        ? 'bg-brand-gold text-[#1F2430]'
                        : 'bg-black/5 text-ink-muted dark:bg-white/10'
                    }`}
                  >
                    2. Details
                  </button>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {/* === BULK ADD TAB === */}
          {activeTab === 'bulk' && !isEditMode && !isMoveMode ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#1F2430]/15 bg-black/[0.02] p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                <p className="font-extrabold text-ink">
                  Target topic: {selectedSection.title} · {selectedGroupLabel}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <select
                    aria-label="Bulk target section"
                    value={sectionId}
                    onChange={(e) => {
                      setSectionId(e.target.value);
                      setGroupId(getMyProblemsGroupId(e.target.value));
                    }}
                    className="min-h-[40px] rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-base font-bold text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                  >
                    {A2Z_SHEET.sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.orderIndex}. {s.title}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Bulk target group"
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="min-h-[40px] rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-base font-bold text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                  >
                    <option value={getMyProblemsGroupId(selectedSection.id)}>
                      My Problems (default)
                    </option>
                    {selectedSection.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                  Paste links (1 per line — optional: Title | https://...)
                </span>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`https://www.geeksforgeeks.org/problems/leaders-in-an-array/1\nMissing Number | https://leetcode.com/problems/missing-number/`}
                  data-testid="a2z-bulk-textarea"
                  className="w-full rounded-xl border-2 border-[#1F2430]/20 bg-white p-3 font-mono text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                />
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleParseBulk}
                data-testid="a2z-bulk-preview-btn"
              >
                Preview Parsed Links (max {MAX_BULK_ADD_ITEMS})
              </Button>

              {bulkTruncated > 0 && (
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  Max {MAX_BULK_ADD_ITEMS} items per batch — {bulkTruncated} extra line(s) skipped.
                </p>
              )}

              {bulkRows.length > 0 && (
                <div className="space-y-2" data-testid="a2z-bulk-preview-list">
                  {bulkRows.map((row, idx) => (
                    <div
                      key={`${row.lineNumber}-${row.raw}`}
                      className={`flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                        row.valid
                          ? 'border-emerald-400/40 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-rose-400/50 bg-rose-50/60 dark:bg-rose-950/30'
                      }`}
                    >
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                          A2Z_PLATFORM_BY_ID[row.platform]?.badgeClass ??
                          A2Z_PLATFORM_BY_ID.other.badgeClass
                        }`}
                      >
                        {A2Z_PLATFORM_BY_ID[row.platform]?.shortLabel ?? 'WEB'}
                      </span>
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBulkRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, title: val } : r))
                          );
                        }}
                        aria-label={`Title for row ${row.lineNumber}`}
                        className="min-h-[36px] min-w-[140px] flex-1 rounded-lg border border-[#1F2430]/20 bg-white px-2 text-base font-bold text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                      />
                      <button
                        type="button"
                        onClick={() => setBulkRows((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove row ${row.lineNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      {!row.valid && (
                        <span className="w-full text-[11px] font-bold text-rose-600 dark:text-rose-300">
                          {row.error}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : step === 1 || isMoveMode ? (
            /* === STEP 1: CHOOSE TOPIC === */
            <div className="space-y-4" data-testid="a2z-step-topic">
              {recentTopicChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                    Quick:
                  </span>
                  {recentTopicChips.map((chip) => (
                    <button
                      key={`${chip.sectionId}:${chip.groupId}`}
                      type="button"
                      onClick={() => {
                        setSectionId(chip.sectionId);
                        setGroupId(chip.groupId);
                      }}
                      className={`min-h-[32px] rounded-full border px-2.5 text-xs font-bold transition-colors ${
                        sectionId === chip.sectionId
                          ? 'border-[#1F2430] bg-brand-gold text-[#1F2430]'
                          : 'border-[#1F2430]/20 bg-white text-ink hover:border-brand-red dark:border-white/15 dark:bg-[#141B30]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={topicQuery}
                  onChange={(e) => {
                    setTopicQuery(e.target.value);
                    setActiveSecIdx(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setActiveSecIdx((i) => Math.min(filteredSections.length - 1, i + 1));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveSecIdx((i) => Math.max(0, i - 1));
                    } else if (e.key === 'Enter' && filteredSections[activeSecIdx]) {
                      e.preventDefault();
                      const chosen = filteredSections[activeSecIdx];
                      setSectionId(chosen.id);
                      setGroupId(getMyProblemsGroupId(chosen.id));
                    }
                  }}
                  placeholder="Search section or group (e.g. Arrays, Linked-List, DP)..."
                  data-testid="a2z-topic-search"
                  className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white pl-9 pr-3 text-base text-ink focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {/* Sections list */}
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                    1. Choose Section
                  </p>
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-[#1F2430]/15 bg-black/[0.015] p-1.5 dark:border-white/12 dark:bg-white/[0.02]">
                    {filteredSections.map((sec, idx) => {
                      const active = sec.id === sectionId;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => {
                            setSectionId(sec.id);
                            setGroupId(getMyProblemsGroupId(sec.id));
                            setActiveSecIdx(idx);
                          }}
                          data-testid={`a2z-pick-section-${sec.slug}`}
                          className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                            active
                              ? 'bg-brand-red text-white'
                              : idx === activeSecIdx
                                ? 'bg-black/5 text-ink dark:bg-white/10'
                                : 'text-ink hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          <span className="truncate">
                            {sec.orderIndex}. {sec.title}
                          </span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Groups inside section */}
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                    2. Choose Group in {selectedSection.title}
                  </p>
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-[#1F2430]/15 bg-black/[0.015] p-1.5 dark:border-white/12 dark:bg-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => setGroupId(getMyProblemsGroupId(selectedSection.id))}
                      data-testid="a2z-pick-group-my-problems"
                      className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                        groupId === getMyProblemsGroupId(selectedSection.id)
                          ? 'bg-purple-600 text-white'
                          : 'text-ink hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>No specific group → My Problems</span>
                      {groupId === getMyProblemsGroupId(selectedSection.id) && (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      )}
                    </button>

                    {customGroupsForSection.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setGroupId(grp.id)}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                          groupId === grp.id
                            ? 'bg-purple-600 text-white'
                            : 'text-ink hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">{grp.name} (Custom)</span>
                        {groupId === grp.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    ))}

                    {selectedSection.groups.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setGroupId(grp.id)}
                        data-testid={`a2z-pick-group-${grp.slug}`}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold transition-colors ${
                          groupId === grp.id
                            ? 'bg-brand-red text-white'
                            : 'text-ink hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">{grp.title}</span>
                        {groupId === grp.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>

                  {/* Inline Create New Group */}
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="Create new group..."
                      className="min-h-[40px] flex-1 rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      loading={creatingGroup}
                      leftIcon={<FolderPlus className="h-3.5 w-3.5" />}
                      disabled={!newGroupName.trim()}
                      onClick={() => void handleCreateGroup()}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* === STEP 2: PROBLEM DETAILS === */
            <div className="space-y-4" data-testid="a2z-step-details">
              {/* URL Input + Platform detection */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="a2z-custom-url"
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-ink-muted"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Problem Link (optional, https://)
                  </label>
                  {urlCheck?.valid && (
                    <span
                      data-testid="a2z-detected-platform"
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${platformMeta.badgeClass}`}
                    >
                      {platformMeta.label} · {urlCheck.host}
                    </span>
                  )}
                </div>
                <input
                  id="a2z-custom-url"
                  type="url"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setBypassDupWarning(false);
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData?.getData('text');
                    if (pasted) {
                      window.setTimeout(() => void handleProcessUrl(pasted), 0);
                    }
                  }}
                  onBlur={() => void handleProcessUrl(url)}
                  placeholder="https://www.geeksforgeeks.org/problems/..."
                  data-testid="a2z-custom-url-input"
                  className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
                />
                {url.trim() && urlCheck && !urlCheck.valid && (
                  <p role="alert" aria-live="polite" className="text-xs font-bold text-rose-600 dark:text-rose-300">
                    {urlCheck.reason}
                  </p>
                )}
              </div>

              {/* Duplicate Detection Banners */}
              {duplicateMatch.officialMatch && !bypassDupWarning && !isEditMode && (
                <div
                  role="alert"
                  data-testid="a2z-dup-official-banner"
                  className="rounded-2xl border-2 border-amber-500/55 bg-amber-50 p-3 text-xs dark:bg-amber-950/45"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="font-extrabold text-amber-950 dark:text-amber-100">
                        This is already in the sheet as &ldquo;{duplicateMatch.officialMatch.item.title}&rdquo; ({duplicateMatch.officialMatch.sectionTitle}).
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          loading={saving}
                          onClick={() => void handleMarkOfficialDoneAndAttach(duplicateMatch.officialMatch!.item)}
                          data-testid="a2z-dup-mark-official-btn"
                        >
                          Mark that one done &amp; attach link
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setBypassDupWarning(true)}
                          data-testid="a2z-dup-save-separate-btn"
                        >
                          Add as separate anyway
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {duplicateMatch.customMatch && !duplicateMatch.officialMatch && !bypassDupWarning && !isEditMode && (
                <div
                  role="alert"
                  data-testid="a2z-dup-custom-banner"
                  className="rounded-2xl border-2 border-purple-500/45 bg-purple-50 p-3 text-xs dark:bg-purple-950/45"
                >
                  <p className="font-extrabold text-purple-950 dark:text-purple-100">
                    Already saved in your custom problems: &ldquo;{duplicateMatch.customMatch.title}&rdquo;
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        useRoadmapStore.getState().openA2zAddModal({
                          mode: 'edit',
                          editItemId: duplicateMatch.customMatch!.id,
                          editSectionId: duplicateMatch.customMatch!.sectionId,
                        });
                      }}
                    >
                      Open existing
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setBypassDupWarning(true)}
                    >
                      Save anyway
                    </Button>
                  </div>
                </div>
              )}

              {/* Title Input */}
              <div className="space-y-1">
                <label
                  htmlFor="a2z-custom-title"
                  className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted"
                >
                  Problem Title *
                </label>
                <input
                  id="a2z-custom-title"
                  type="text"
                  maxLength={200}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setTitleGuessed(false);
                    setBypassDupWarning(false);
                  }}
                  placeholder="e.g. Leaders in an Array"
                  data-testid="a2z-custom-title-input"
                  className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 py-2 text-base font-bold text-ink focus:border-brand-red focus:outline-none dark:border-white/15 dark:bg-[#0D1322]"
                />
                {titleGuessed && (
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Title guessed from link, please check.
                  </p>
                )}
              </div>

              {/* Smart Topic Suggest */}
              {topicSuggestion && topicSuggestion.sectionId !== sectionId && !isEditMode && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/45 bg-sky-50/80 px-3 py-2 text-xs dark:bg-sky-950/40">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sky-900 dark:text-sky-200">
                    <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                    Suggested topic: <strong>{topicSuggestion.sectionTitle}</strong> (matched &ldquo;{topicSuggestion.keyword}&rdquo;)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSectionId(topicSuggestion.sectionId);
                      setGroupId(getMyProblemsGroupId(topicSuggestion.sectionId));
                    }}
                    className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-sky-700"
                  >
                    Switch
                  </button>
                </div>
              )}

              {/* Difficulty & Status 3D Radiogroups */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                    Difficulty
                  </span>
                  <div role="radiogroup" aria-label="Problem difficulty" className="grid grid-cols-3 gap-1.5">
                    {(['Easy', 'Medium', 'Hard'] as A2zCustomDifficulty[]).map((d) => {
                      const active = level === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setLevel(d)}
                          data-testid={`a2z-diff-${d.toLowerCase()}`}
                          className={`min-h-[44px] rounded-xl border-2 text-xs font-extrabold transition-all ${
                            active
                              ? d === 'Easy'
                                ? 'border-[#1F2430] bg-emerald-500 text-white shadow-[0_3px_0_#14532D]'
                                : d === 'Medium'
                                  ? 'border-[#1F2430] bg-amber-400 text-[#1F2430] shadow-[0_3px_0_#92400E]'
                                  : 'border-[#1F2430] bg-rose-500 text-white shadow-[0_3px_0_#881337]'
                              : 'border-[#1F2430]/20 bg-white text-ink hover:border-brand-red dark:border-white/15 dark:bg-[#141B30]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                    Status
                  </span>
                  <div role="radiogroup" aria-label="Problem status" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {(
                      [
                        { id: 'solved', label: 'Solved' },
                        { id: 'revisit', label: 'Revisit' },
                        { id: 'stuck', label: 'Stuck' },
                        { id: 'todo', label: 'To-do' },
                      ] as Array<{ id: A2zCustomStatus; label: string }>
                    ).map((st) => {
                      const active = status === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setStatus(st.id)}
                          className={`min-h-[44px] rounded-xl border-2 px-1 text-[11px] font-extrabold transition-colors ${
                            active
                              ? 'border-[#1F2430] bg-brand-red text-white shadow-[0_2px_0_#8E0D22]'
                              : 'border-[#1F2430]/20 bg-white text-ink hover:border-brand-red dark:border-white/15 dark:bg-[#141B30]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Date, Attempts, Time */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                    Date Solved
                  </span>
                  <input
                    type="date"
                    value={solvedOn}
                    onChange={(e) => setSolvedOn(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/20 bg-white px-2.5 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                  />
                </label>

                <div className="space-y-1">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                    Attempts
                  </span>
                  <div className="flex min-h-[44px] items-center justify-between rounded-xl border-2 border-[#1F2430]/20 bg-white px-2 dark:border-white/15 dark:bg-[#0D1322]">
                    <button
                      type="button"
                      onClick={() => setAttempts((a) => Math.max(0, a - 1))}
                      aria-label="Decrease attempts"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-extrabold tabular-nums text-ink">{attempts}</span>
                    <button
                      type="button"
                      onClick={() => setAttempts((a) => Math.min(1000, a + 1))}
                      aria-label="Increase attempts"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="block text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                    Time (min)
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      value={timeTakenMin}
                      onChange={(e) => setTimeTakenMin(Math.max(0, Math.min(1440, Number(e.target.value) || 0)))}
                      className="min-h-[44px] w-16 rounded-xl border-2 border-[#1F2430]/20 bg-white px-2 text-center text-base font-extrabold text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                    />
                    <div className="flex flex-wrap gap-1">
                      {[15, 30, 45, 60].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setTimeTakenMin(m)}
                          className={`rounded-lg border px-1.5 py-1 text-[10px] font-extrabold ${
                            timeTakenMin === m
                              ? 'border-brand-red bg-brand-red text-white'
                              : 'border-[#1F2430]/15 bg-white text-ink-muted dark:border-white/15 dark:bg-[#141B30]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                  Tags ({tags.length}/10)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-red/12 px-2.5 py-0.5 text-xs font-bold text-brand-red-deep dark:bg-rose-950/60 dark:text-rose-200"
                    >
                      #{t} <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {DSA_TOPIC_TAGS.slice(0, 10).map((t) => {
                    const picked = tags.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => (picked ? setTags((p) => p.filter((x) => x !== t)) : addTag(t))}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                          picked
                            ? 'border-brand-red bg-brand-red text-white'
                            : 'border-[#1F2430]/15 bg-white text-ink-muted hover:text-ink dark:border-white/15 dark:bg-[#141B30]'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={30}
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag(customTagInput);
                      }
                    }}
                    placeholder="Add custom tag..."
                    className="min-h-[40px] flex-1 rounded-xl border border-[#1F2430]/20 bg-white px-2.5 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                  />
                  <Button type="button" size="sm" variant="outline" onClick={() => addTag(customTagInput)}>
                    Add Tag
                  </Button>
                </div>
              </div>

              {/* Complexity */}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={timeComplexity}
                  onChange={(e) => setTimeComplexity(e.target.value)}
                  placeholder="Time: e.g. O(n)"
                  className="min-h-[44px] rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={spaceComplexity}
                  onChange={(e) => setSpaceComplexity(e.target.value)}
                  placeholder="Space: e.g. O(1)"
                  className="min-h-[44px] rounded-xl border-2 border-[#1F2430]/20 bg-white px-3 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                />
              </div>

              {/* Approach & Notes */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="a2z-custom-approach" className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                    My Approach ({approach.length}/4000)
                  </label>
                  <button
                    type="button"
                    onClick={() => setApproachMono((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1F2430]/20 px-2 py-0.5 text-[10px] font-bold text-ink-muted hover:text-ink dark:border-white/15"
                  >
                    <Code2 className="h-3 w-3" />
                    {approachMono ? 'Prose' : 'Code font'}
                  </button>
                </div>
                <textarea
                  id="a2z-custom-approach"
                  rows={3}
                  maxLength={4000}
                  value={approach}
                  onChange={(e) => setApproach(e.target.value)}
                  placeholder="Intuition, key trick, markdown or short code snippet..."
                  className={`w-full rounded-xl border-2 border-[#1F2430]/20 bg-white p-2.5 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322] ${
                    approachMono ? 'font-mono' : ''
                  }`}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
                  Notes ({notes.length}/2000)
                </span>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Mistakes or edge cases to remember..."
                  className="w-full rounded-xl border-2 border-[#1F2430]/20 bg-white p-2.5 text-base text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                />
              </label>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#1F2430]/12 bg-black/[0.02] p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={bookmarked}
                    onChange={(e) => setBookmarked(e.target.checked)}
                    className="h-4 w-4 accent-brand-red"
                  />
                  <Bookmark className="h-3.5 w-3.5 text-amber-600" />
                  Bookmark
                </label>

                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={alsoLogTracker}
                    onChange={(e) => setAlsoLogTracker(e.target.checked)}
                    data-testid="a2z-also-log-tracker-checkbox"
                    className="h-4 w-4 accent-brand-red"
                  />
                  Also log in DSA tracker
                </label>

                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={includeExtras}
                    onChange={(e) => setIncludeExtras(e.target.checked)}
                    className="h-4 w-4 accent-brand-red"
                  />
                  Count in overall A2Z progress
                </label>
              </div>

              {formError && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-200"
                >
                  {formError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <footer className="shrink-0 border-t border-nb-line bg-nb-paper-2 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5">
          {activeTab === 'bulk' && !isEditMode && !isMoveMode ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={bulkSaving}
                disabled={bulkRows.filter((r) => r.valid && r.title.trim()).length === 0}
                onClick={() => void handleSaveBulk()}
                data-testid="a2z-bulk-save-btn"
              >
                Save {bulkRows.filter((r) => r.valid && r.title.trim()).length} Problems
              </Button>
            </div>
          ) : step === 1 && !isMoveMode ? (
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setStep(2)}
                data-testid="a2z-topic-next-btn"
              >
                Next: Problem Details
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={!isMoveMode ? <ArrowLeft className="h-4 w-4" /> : undefined}
                onClick={() => (isMoveMode ? onClose() : setStep(1))}
              >
                {isMoveMode ? 'Cancel' : 'Back to Topic'}
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {!isEditMode && !isMoveMode && (
                  <Button
                    type="button"
                    variant="gold"
                    size="sm"
                    disabled={saving || !isSingleValid}
                    onClick={() => void handleSaveSingle(true)}
                  >
                    Save &amp; Add Another
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={saving}
                  disabled={!isMoveMode && !isSingleValid}
                  onClick={() => void handleSaveSingle(false)}
                  data-testid="a2z-save-problem-btn"
                >
                  {isMoveMode ? 'Move Here' : isEditMode ? 'Update Problem' : 'Save Problem'}
                </Button>
              </div>
            </div>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
}
