// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CMGAA3RBIL
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Clock,
  Filter,
  FoldVertical,
  Flame,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UnfoldVertical,
  WifiOff,
  X,
} from 'lucide-react';
import { AppShell, Breadcrumbs } from '@/components/layout';
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Mascot,
  Modal,
  ProgressBar,
  ProgressRing,
  Skeleton,
  useToast,
} from '@/components/ui';
import { computeEffectiveA2zProgress } from '@/data/a2z/customHelpers';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import { A2Z_PLATFORMS } from '@/data/a2z/platforms';
import { computeOverallA2zProgress } from '@/data/a2z/progress';
import {
  buildA2zHash,
  computeA2zPaceEstimate,
  computeLevelBreakdown,
  filterA2zSheet,
  findNextUpItem,
  findResumeItem,
  hasActiveA2zFilters,
  parseA2zHash,
  type A2zFilterCriteria,
  type A2zLinkTypeFilter,
} from '@/data/a2z/selectors';
import { A2Z_ATTRIBUTION, A2Z_SHEET } from '@/data/a2z/sheet';
import {
  extractLeetCodeSlugFromUrl,
  normalizeProblemKey,
  resolveA2zTrackerDifficulty,
  shouldAutoLogOnA2zTick,
} from '@/data/a2z/trackerSync';
import type {
  A2zCustomItem,
  A2zCustomStatus,
  A2zGroup,
  A2zItem,
  A2zSection,
} from '@/data/a2z/types';
import { useAuth } from '@/features/auth/useAuth';
import { DsaFormModal, type DsaFormPrefill } from '@/features/dsa/components/DsaFormModal';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { updateA2zItemProgress, type LeetCodeInput } from '@/lib/firestoreService';
import { useMotion } from '@/motion';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { LeetCodeQuestionDoc } from '@/types';
import { A2zAnalyticsBlock } from './A2zAnalyticsBlock';
import { A2zCustomNoteSheet } from './A2zCustomNoteSheet';
import { A2zCustomRow } from './A2zCustomRow';
import { A2zEditLinksModal } from './A2zEditLinksModal';
import { A2zExtraLinksModal } from './A2zExtraLinksModal';
import { A2zMyProblemsSummary } from './A2zMyProblemsSummary';
import { A2zNoteModal } from './A2zNoteModal';
import { A2zRow } from './A2zRow';
import { A2zSectionCard } from './A2zSectionCard';
import { A2zSectionRail } from './A2zSectionRail';
import { RoadmapModeSwitch } from './RoadmapModeSwitch';
import { loadAllCustomSectionsOnce, useA2zCustomStore } from './a2zCustomStore';
import { useA2zStore, useA2zSyncEffect } from './a2zProgressStore';
import {
  addExtraLinkToOfficialItem,
  deleteCustomA2zItemAction,
  duplicateCustomA2zItem,
  removeExtraLinkFromOfficialItem,
  saveCustomA2zItem,
  syncCustomA2zToTracker,
  toggleCustomA2zBookmark,
  toggleCustomA2zDone,
  undoCustomA2zAction,
  updateCustomA2zStatus,
} from './useA2zCustomStore';
import {
  recordA2zOpenedItem,
  resetA2zItemProgress,
  saveA2zLinkOverrideAction,
  saveA2zNote,
  syncA2zItemToDsaTracker,
  toggleA2zBookmark,
  toggleA2zItemDone,
  undoLastA2zTick,
  unlinkOrUpdateTrackerOnA2zUntick,
  updateA2zCollapsedGroups,
  updateA2zPaceTarget,
  useA2zReverseTrackerSync,
} from './useA2zStore';

type ViewMode = 'tree' | 'compact' | 'focus';

const ALL_A2Z_GROUP_IDS = A2Z_SHEET.sections.flatMap((s) => s.groups.map((g) => g.id));
const DEFAULT_OPEN_GROUP_ID = A2Z_SHEET.sections[0]?.groups[0]?.id;

const DEFAULT_FILTERS: A2zFilterCriteria = {
  query: '',
  levels: [],
  statuses: [],
  linkTypes: [],
  sectionId: 'all',
};

function toggleArrayValue<T extends string>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
}

function A2zUndoToast({ uid, onError }: { uid?: string; onError: (msg: string) => void }) {
  const undoBanner = useA2zStore((s) => s.undoBanner);
  if (!undoBanner) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="a2z-undo-toast"
      className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border-2 border-[#1F2430] bg-[#1F2430] px-4 py-2.5 text-xs font-bold text-white shadow-sticker md:bottom-6"
    >
      <span className="min-w-0 truncate">Completed &ldquo;{undoBanner.title}&rdquo;</span>
      <button
        type="button"
        onClick={() => void undoLastA2zTick(uid, onError)}
        data-testid="a2z-undo-btn"
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-brand-gold px-3 py-1 font-display text-xs font-extrabold text-[#1F2430]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Undo
      </button>
    </div>
  );
}

function A2zCustomUndoToast({ uid, onError }: { uid?: string; onError: (msg: string) => void }) {
  const undoBanner = useA2zCustomStore((s) => s.undoBanner);
  if (!undoBanner) return null;
  const label =
    undoBanner.kind === 'deleted'
      ? `Deleted "${undoBanner.item.title}"`
      : `Added "${undoBanner.item.title}"`;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="a2z-custom-undo-toast"
      className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border-2 border-[#1F2430] bg-[#1F2430] px-4 py-2.5 text-xs font-bold text-white shadow-sticker md:bottom-6"
    >
      <span className="min-w-0 truncate">{label}</span>
      <button
        type="button"
        onClick={() => void undoCustomA2zAction(uid, onError)}
        data-testid="a2z-custom-undo-btn"
        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-brand-gold px-3 py-1 font-display text-xs font-extrabold text-[#1F2430]"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        Undo
      </button>
    </div>
  );
}

export function A2zSheetPage() {
  const { user } = useAuth();
  const { hash } = useLocation();
  const toast = useToast();
  const { level: funLevel, reduced } = useMotion();
  const isOff = reduced || funLevel === 'off';
  const openA2zAddModal = useRoadmapStore((s) => s.openA2zAddModal);

  useA2zSyncEffect(0);
  const loading = useA2zStore((s) => s.loading);
  const error = useA2zStore((s) => s.error);
  const settings = useA2zStore((s) => s.settings);
  const customBySection = useA2zCustomStore((s) => s.customBySection);
  const [settledProgress, setSettledProgress] = useState(
    () => useA2zStore.getState().progressBySection
  );

  useEffect(() => {
    let timerId: number | null = null;
    const unsub = useA2zStore.subscribe((state, prevState) => {
      if (state.progressBySection === prevState.progressBySection) return;
      if (timerId !== null) window.clearTimeout(timerId);
      const nextSnapshot = state.progressBySection;
      timerId = window.setTimeout(() => {
        timerId = null;
        startTransition(() => {
          setSettledProgress(nextSnapshot);
        });
      }, 60);
    });
    return () => {
      unsub();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  const progressBySection = settledProgress;
  const deferredProgress = settledProgress;
  const { questions } = useLeetCode();
  const { currentWeekIndex } = useRoadmapMetrics();

  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [filters, setFilters] = useState<A2zFilterCriteria>(DEFAULT_FILTERS);
  const [originFilter, setOriginFilter] = useState<'all' | 'official' | 'mine'>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const initialParsedHash = parseA2zHash(hash || (typeof window !== 'undefined' ? window.location.hash : ''));
  const initialHashSection = initialParsedHash.sectionSlug
    ? A2Z_SHEET.sections.find((s) => s.slug === initialParsedHash.sectionSlug)
    : undefined;
  const initialHashGroup =
    initialHashSection && initialParsedHash.groupSlug
      ? initialHashSection.groups.find((g) => g.slug === initialParsedHash.groupSlug)
      : undefined;

  const [activeSectionId, setActiveSectionId] = useState<string>(
    initialHashSection?.id ?? A2Z_SHEET.sections[0]?.id ?? ''
  );
  const [forcedOpenGroups, setForcedOpenGroups] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    if (initialHashGroup) {
      initial.add(initialHashGroup.id);
    } else if (initialHashSection?.groups[0]) {
      initial.add(initialHashSection.groups[0].id);
    } else if (DEFAULT_OPEN_GROUP_ID) {
      initial.add(DEFAULT_OPEN_GROUP_ID);
    }
    return initial;
  });
  const [prevHash, setPrevHash] = useState<string>(hash);

  const [noteModalItem, setNoteModalItem] = useState<A2zItem | null>(null);
  const [editLinksItem, setEditLinksItem] = useState<A2zItem | null>(null);
  const [extraLinksItem, setExtraLinksItem] = useState<A2zItem | null>(null);
  const [customNoteItem, setCustomNoteItem] = useState<A2zCustomItem | null>(null);
  const [deleteCustomPrompt, setDeleteCustomPrompt] = useState<A2zCustomItem | null>(null);
  const [dsaModalState, setDsaModalState] = useState<{
    item: A2zItem;
    prefill: DsaFormPrefill;
  } | null>(null);
  const [autoLogPromptItem, setAutoLogPromptItem] = useState<A2zItem | null>(null);
  const [untickTrackerPrompt, setUntickTrackerPrompt] = useState<{
    item: A2zItem;
    question: LeetCodeQuestionDoc;
  } | null>(null);

  useA2zReverseTrackerSync(user?.uid, questions, progressBySection, settings);
  const paceTargetPerWeek = settings?.paceTargetPerWeek ?? 15;
  const [prevPaceTarget, setPrevPaceTarget] = useState<number>(paceTargetPerWeek);
  const [paceInput, setPaceInput] = useState<string>(String(paceTargetPerWeek));

  if (prevPaceTarget !== paceTargetPerWeek) {
    setPrevPaceTarget(paceTargetPerWeek);
    setPaceInput(String(paceTargetPerWeek));
  }

  if (prevHash !== hash) {
    setPrevHash(hash);
    const parsed = parseA2zHash(hash);
    if (parsed.sectionSlug) {
      const sec = A2Z_SHEET.sections.find((s) => s.slug === parsed.sectionSlug);
      if (sec) {
        setFilters(DEFAULT_FILTERS);
        setActiveSectionId(sec.id);
        const targetGroup = parsed.groupSlug
          ? sec.groups.find((g) => g.slug === parsed.groupSlug)
          : sec.groups[0];
        if (targetGroup && !forcedOpenGroups.has(targetGroup.id)) {
          const next = new Set(forcedOpenGroups);
          next.add(targetGroup.id);
          setForcedOpenGroups(next);
        }
      }
    }
  }
  const [offlineMode, setOfflineMode] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const sectionElementsRef = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const onOnline = () => setOfflineMode(false);
    const onOffline = () => setOfflineMode(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Derived collapsed group set: collapse all groups by default except the active/initial one
  // so only expanded groups mount rows (~6-30 rows instead of 484 on first load).
  const savedCollapsedGroups = settings?.collapsedGroups;
  const lastOpenedItemId = settings?.lastOpenedItemId;
  const collapsedSet = useMemo(() => {
    const raw = savedCollapsedGroups
      ? new Set(savedCollapsedGroups)
      : new Set(ALL_A2Z_GROUP_IDS);

    if (!savedCollapsedGroups && lastOpenedItemId) {
      for (const sec of A2Z_SHEET.sections) {
        for (const grp of sec.groups) {
          if (grp.items.some((i) => i.id === lastOpenedItemId)) {
            raw.delete(grp.id);
          }
        }
      }
    }

    for (const forced of forcedOpenGroups) raw.delete(forced);
    return raw;
  }, [forcedOpenGroups, lastOpenedItemId, savedCollapsedGroups]);

  // Overall, effective (with optional extras), level breakdown, pace estimate, nextUp & resume targets
  const overall = useMemo(
    () => computeOverallA2zProgress(A2Z_SHEET, deferredProgress),
    [deferredProgress]
  );

  const effectiveProgress = useMemo(
    () =>
      computeEffectiveA2zProgress({
        officialDone: overall.problemsDone,
        officialTotal: overall.problemsTotal,
        customCounts: settings?.customCounts,
        customBySection,
        includeExtras: Boolean(settings?.includeExtrasInProgress),
      }),
    [customBySection, overall.problemsDone, overall.problemsTotal, settings?.customCounts, settings?.includeExtrasInProgress]
  );

  const sectionSummaryMap = useMemo(
    () => Object.fromEntries(overall.sections.map((s) => [s.sectionId, s])),
    [overall.sections]
  );

  const levelBreakdown = useMemo(
    () => computeLevelBreakdown(A2Z_SHEET, deferredProgress),
    [deferredProgress]
  );

  const pace = useMemo(
    () => computeA2zPaceEstimate(A2Z_SHEET, deferredProgress, paceTargetPerWeek),
    [deferredProgress, paceTargetPerWeek]
  );

  const nextUp = useMemo(
    () => findNextUpItem(A2Z_SHEET, deferredProgress, settings?.lastOpenedItemId),
    [deferredProgress, settings?.lastOpenedItemId]
  );

  const resumeTarget = useMemo(
    () => findResumeItem(A2Z_SHEET, settings?.lastOpenedItemId),
    [settings?.lastOpenedItemId]
  );

  const customFilterActive = originFilter !== 'all' || platformFilter !== 'all';
  const filtersActive = useMemo(
    () => hasActiveA2zFilters(filters) || customFilterActive,
    [customFilterActive, filters]
  );

  // Lazily load all custom sections only when user searches or filters by Mine/Platform
  useEffect(() => {
    if (filters.query.trim().length > 0 || customFilterActive) {
      void loadAllCustomSectionsOnce(user?.uid);
    }
  }, [customFilterActive, filters.query, user?.uid]);

  const filteredResults = useMemo(() => {
    if (!filtersActive) return null;
    if (originFilter === 'mine' || platformFilter !== 'all') return null;
    return filterA2zSheet(A2Z_SHEET, deferredProgress, settings, filters);
  }, [deferredProgress, filters, filtersActive, originFilter, platformFilter, settings]);

  const filteredCustomGroups = useMemo(() => {
    if (!filtersActive || originFilter === 'official') return [];
    const q = filters.query.trim().toLowerCase();
    const groups: Array<{ section: A2zSection; items: A2zCustomItem[] }> = [];

    for (const section of A2Z_SHEET.sections) {
      if (filters.sectionId !== 'all' && filters.sectionId !== section.id) continue;
      const items = Object.values(customBySection[section.id]?.items ?? {}).filter(
        (it): it is A2zCustomItem => Boolean(it)
      );
      const matched = items.filter((it) => {
        if (platformFilter !== 'all' && it.platform !== platformFilter) return false;
        if (filters.statuses.length > 0) {
          const ok = filters.statuses.some((st) => {
            if (st === 'done') return it.done || it.status === 'solved';
            if (st === 'todo') return !it.done && it.status !== 'solved';
            if (st === 'bookmarked') return it.bookmarked;
            if (st === 'has-note') return Boolean(it.notes.trim() || it.approach.trim());
            return true;
          });
          if (!ok) return false;
        }
        if (filters.levels.length > 0) {
          const mapped = it.level === 'Easy' ? 'Basic' : it.level === 'Medium' ? 'Core' : 'Pro';
          if (!filters.levels.includes(mapped)) return false;
        }
        if (q) {
          const hay = `${it.title} ${it.tags.join(' ')} ${it.notes} ${it.approach} ${it.platform}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (matched.length > 0) {
        matched.sort((a, b) => a.order - b.order);
        groups.push({ section, items: matched });
      }
    }
    return groups;
  }, [customBySection, filters, filtersActive, originFilter, platformFilter]);

  const totalFilteredMatches =
    (filteredResults?.totalMatched ?? 0) +
    filteredCustomGroups.reduce((sum, g) => sum + g.items.length, 0);

  // Scrollspy on section containers
  useEffect(() => {
    if (filtersActive || viewMode === 'focus') return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          const secId = visible[0].target.getAttribute('data-a2z-section-id');
          if (secId) setActiveSectionId(secId);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.01 }
    );

    for (const sec of A2Z_SHEET.sections) {
      const el = sectionElementsRef.current[sec.id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [filtersActive, viewMode]);

  // Deep-link hash scroll effect (#arrays or #arrays/faqs-medium), supporting both router & native hashchange
  useEffect(() => {
    const syncHashAndScroll = (rawHash: string) => {
      const { sectionSlug, groupSlug } = parseA2zHash(rawHash);
      if (!sectionSlug) return;
      const section = A2Z_SHEET.sections.find((s) => s.slug === sectionSlug);
      if (!section) return;

      setFilters(DEFAULT_FILTERS);
      setActiveSectionId(section.id);

      const group = groupSlug
        ? section.groups.find((g) => g.slug === groupSlug)
        : section.groups[0];
      if (group) {
        setForcedOpenGroups((prev) => {
          const next = new Set(prev);
          next.add(group.id);
          return next;
        });
      }

      const targetDomId = group ? `a2z-group-${group.id}` : `a2z-sec-${section.id}`;
      window.setTimeout(() => {
        const el = document.getElementById(targetDomId);
        el?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 120);
    };

    const initialTarget = hash || window.location.hash;
    if (initialTarget) {
      const { sectionSlug, groupSlug } = parseA2zHash(initialTarget);
      const section = sectionSlug ? A2Z_SHEET.sections.find((s) => s.slug === sectionSlug) : undefined;
      if (section) {
        const group = groupSlug ? section.groups.find((g) => g.slug === groupSlug) : undefined;
        const targetDomId = group ? `a2z-group-${group.id}` : `a2z-sec-${section.id}`;
        const timer = window.setTimeout(() => {
          document.getElementById(targetDomId)?.scrollIntoView({ behavior: 'auto', block: 'start' });
        }, 120);
        const onHashChange = () => syncHashAndScroll(window.location.hash);
        window.addEventListener('hashchange', onHashChange);
        return () => {
          window.clearTimeout(timer);
          window.removeEventListener('hashchange', onHashChange);
        };
      }
    }

    const onHashChange = () => syncHashAndScroll(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [hash]);

  const jumpToTarget = useCallback(
    (sectionSlug: string, groupSlug?: string) => {
      const section = A2Z_SHEET.sections.find((s) => s.slug === sectionSlug);
      if (!section) return;
      setActiveSectionId(section.id);
      if (filtersActive) setFilters(DEFAULT_FILTERS);

      const group = groupSlug
        ? section.groups.find((g) => g.slug === groupSlug)
        : section.groups[0];
      if (group) {
        setForcedOpenGroups((prev) => {
          const next = new Set(prev);
          next.add(group.id);
          return next;
        });
      }

      const nextHash = buildA2zHash(sectionSlug, groupSlug ? group?.slug : undefined);
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }

      window.setTimeout(() => {
        const targetEl = document.getElementById(
          group ? `a2z-group-${group.id}` : `a2z-sec-${section.id}`
        );
        targetEl?.scrollIntoView({ behavior: isOff ? 'auto' : 'smooth', block: 'start' });
      }, 60);
    },
    [filtersActive, isOff]
  );

  const handleToggleGroup = useCallback(
    (group: A2zGroup, section: A2zSection) => {
      const currentlyCollapsed = collapsedSet.has(group.id);
      const nextSet = new Set(settings?.collapsedGroups ?? collapsedSet);

      if (currentlyCollapsed) {
        nextSet.delete(group.id);
        setForcedOpenGroups((prev) => {
          const next = new Set(prev);
          next.add(group.id);
          return next;
        });
        window.history.replaceState(null, '', buildA2zHash(section.slug, group.slug));
      } else {
        nextSet.add(group.id);
        setForcedOpenGroups((prev) => {
          if (!prev.has(group.id)) return prev;
          const next = new Set(prev);
          next.delete(group.id);
          return next;
        });
      }

      void updateA2zCollapsedGroups(user?.uid, [...nextSet]);
    },
    [collapsedSet, settings?.collapsedGroups, user?.uid]
  );

  const handleExpandAll = useCallback(() => {
    setForcedOpenGroups(new Set(ALL_A2Z_GROUP_IDS));
    void updateA2zCollapsedGroups(user?.uid, []);
  }, [user?.uid]);

  const handleCollapseAll = useCallback(() => {
    setForcedOpenGroups(new Set());
    void updateA2zCollapsedGroups(user?.uid, ALL_A2Z_GROUP_IDS);
  }, [user?.uid]);

  const uidRef = useRef<string | undefined>(user?.uid);
  useEffect(() => {
    uidRef.current = user?.uid;
  }, [user?.uid]);

  const loggedLinksSignature = useMemo(() => {
    const pairs: string[] = [];
    for (const secDoc of Object.values(deferredProgress)) {
      if (!secDoc?.items) continue;
      for (const [id, entry] of Object.entries(secDoc.items)) {
        if (entry?.loggedQuestionId) {
          pairs.push(`${id}=${entry.loggedQuestionId}`);
        }
      }
    }
    pairs.sort();
    return pairs.join('|');
  }, [deferredProgress]);

  const matchedByItemId = useMemo(() => {
    const map = new Map<string, LeetCodeQuestionDoc>();
    if (questions.length === 0) return map;

    const byId = new Map<string, LeetCodeQuestionDoc>();
    const bySlug = new Map<string, LeetCodeQuestionDoc>();
    const byTitleKey = new Map<string, LeetCodeQuestionDoc>();
    for (const q of questions) {
      byId.set(q.id, q);
      const slug = extractLeetCodeSlugFromUrl(q.link);
      if (slug && !bySlug.has(slug)) bySlug.set(slug, q);
      const key = normalizeProblemKey(q.title);
      if (key && !byTitleKey.has(key)) byTitleKey.set(key, q);
    }

    const latestProgress = useA2zStore.getState().progressBySection;
    const overrides = settings?.linkOverrides;
    for (const sec of A2Z_SHEET.sections) {
      const secItems = latestProgress[sec.id]?.items;
      for (const grp of sec.groups) {
        for (const item of grp.items) {
          const loggedId = secItems?.[item.id]?.loggedQuestionId;
          if (loggedId) {
            const byLogged = byId.get(loggedId);
            if (byLogged) {
              map.set(item.id, byLogged);
              continue;
            }
          }
          const resolved = resolveA2zItemLinks(item, overrides?.[item.id]);
          const targetSlug =
            resolved.leetcode.slug?.toLowerCase() ??
            (resolved.leetcode.mode !== 'search'
              ? extractLeetCodeSlugFromUrl(resolved.leetcode.href)
              : null);
          if (targetSlug) {
            const bySlugHit = bySlug.get(targetSlug);
            if (bySlugHit) {
              map.set(item.id, bySlugHit);
              continue;
            }
          }
          const titleHit = byTitleKey.get(normalizeProblemKey(item.title));
          if (titleHit) {
            map.set(item.id, titleHit);
            continue;
          }
          if (resolved.leetcode.verifiedTitle) {
            const aliasHit = byTitleKey.get(normalizeProblemKey(resolved.leetcode.verifiedTitle));
            if (aliasHit) map.set(item.id, aliasHit);
          }
        }
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedLinksSignature, questions, settings?.linkOverrides]);

  const handleJumpToSectionRail = useCallback(
    (sec: A2zSection) => {
      jumpToTarget(sec.slug);
    },
    [jumpToTarget]
  );

  const handleJumpNextUnsolved = useCallback(() => {
    if (!nextUp) {
      toast.success('All A2Z sheet problems completed!');
      return;
    }
    const targetGroup = nextUp.section.groups.find((g) =>
      g.items.some((i) => i.id === nextUp.item.id)
    );
    jumpToTarget(nextUp.section.slug, targetGroup?.slug);
    window.setTimeout(() => {
      const row = document.querySelector<HTMLElement>(
        `[data-a2z-item-id="${nextUp.item.id}"]`
      );
      row?.focus();
    }, 180);
  }, [jumpToTarget, nextUp, toast]);

  const handleToggleItemDoneWithTracker = useCallback(
    async (item: A2zItem, nextDone: boolean) => {
      const uid = uidRef.current;
      const a2zState = useA2zStore.getState();
      const resolved = resolveA2zItemLinks(item, a2zState.settings?.linkOverrides?.[item.id]);
      const existingMatch = matchedByItemId.get(item.id) ?? null;

      await toggleA2zItemDone(uid, item, nextDone, toast.error);

      if (nextDone && item.kind === 'problem') {
        if (existingMatch && existingMatch.status === 'Solved') {
          if (uid && !a2zState.progressBySection[item.sectionId]?.items?.[item.id]?.loggedQuestionId) {
            void updateA2zItemProgress(uid, item.sectionId, item.id, {
              loggedQuestionId: existingMatch.id,
            });
          }
          return;
        }
        const decision = shouldAutoLogOnA2zTick(item, resolved, a2zState.settings?.autoLogMode);
        if (decision === 'always' && uid) {
          const res = await syncA2zItemToDsaTracker({
            uid,
            item,
            status: 'Solved',
            weekId: `w${currentWeekIndex}`,
          });
          if (res) {
            toast.success(
              res.created
                ? `Auto-logged "${res.title}" in DSA Tracker!`
                : `Updated "${res.title}" in DSA Tracker!`
            );
          }
        } else if (decision === 'ask') {
          setAutoLogPromptItem(item);
        }
      } else if (!nextDone && existingMatch && existingMatch.status === 'Solved') {
        setAutoLogPromptItem((curr) => (curr?.id === item.id ? null : curr));
        setUntickTrackerPrompt({ item, question: existingMatch });
      }
    },
    [currentWeekIndex, matchedByItemId, toast]
  );

  const handleQuickSyncFromTracker = useCallback(
    async (item: A2zItem, q: LeetCodeQuestionDoc) => {
      const uid = uidRef.current;
      await toggleA2zItemDone(uid, item, true, toast.error);
      if (uid) {
        await updateA2zItemProgress(uid, item.sectionId, item.id, {
          loggedQuestionId: q.id,
        });
      }
      toast.success(`Synced "${item.title}" from DSA Tracker!`);
    },
    [toast]
  );

  const handleToggleBookmark = useCallback(
    (item: A2zItem) => {
      void toggleA2zBookmark(uidRef.current, item, toast.error);
    },
    [toast]
  );

  const handleResetItem = useCallback(
    (item: A2zItem) => {
      void resetA2zItemProgress(uidRef.current, item, toast.error);
    },
    [toast]
  );

  const handleOpenLink = useCallback((item: A2zItem) => {
    void recordA2zOpenedItem(uidRef.current, item.id);
  }, []);

  const handleOpenExtraLinks = useCallback((item: A2zItem) => {
    setExtraLinksItem(item);
  }, []);

  const handleAddCustomProblem = useCallback(
    (sectionId: string, groupId?: string) => {
      openA2zAddModal({ sectionId, groupId, mode: 'single' });
    },
    [openA2zAddModal]
  );

  const handleToggleCustomDone = useCallback(
    (item: A2zCustomItem, nextDone: boolean) => {
      void toggleCustomA2zDone(uidRef.current, item, nextDone, toast.error);
    },
    [toast]
  );

  const handleToggleCustomBookmark = useCallback(
    (item: A2zCustomItem) => {
      void toggleCustomA2zBookmark(uidRef.current, item, toast.error);
    },
    [toast]
  );

  const handleEditCustom = useCallback(
    (item: A2zCustomItem) => {
      openA2zAddModal({
        sectionId: item.sectionId,
        groupId: item.groupId,
        mode: 'edit',
        editItemId: item.id,
        editSectionId: item.sectionId,
      });
    },
    [openA2zAddModal]
  );

  const handleMoveCustom = useCallback(
    (item: A2zCustomItem) => {
      openA2zAddModal({
        sectionId: item.sectionId,
        groupId: item.groupId,
        mode: 'move',
        editItemId: item.id,
        editSectionId: item.sectionId,
      });
    },
    [openA2zAddModal]
  );

  const handleLogCustomDsa = useCallback(
    (item: A2zCustomItem) => {
      if (!uidRef.current) {
        toast.error('Sign in to sync with DSA Tracker.');
        return;
      }
      void syncCustomA2zToTracker({
        uid: uidRef.current,
        item,
        weekId: `w${currentWeekIndex}`,
      })
        .then((res) => {
          if (res) {
            toast.success(
              res.created
                ? `Logged "${item.title}" in DSA Tracker!`
                : `Updated "${item.title}" in DSA Tracker!`
            );
          }
        })
        .catch((err) => toast.error((err as Error).message || 'Sync failed'));
    },
    [currentWeekIndex, toast]
  );

  const handleSetCustomStatus = useCallback(
    (item: A2zCustomItem, status: A2zCustomStatus) => {
      void updateCustomA2zStatus(uidRef.current, item, status, toast.error);
    },
    [toast]
  );

  const handleDuplicateCustom = useCallback(
    (item: A2zCustomItem) => {
      void duplicateCustomA2zItem(uidRef.current, item)
        .then(() => toast.success(`Duplicated "${item.title}"`))
        .catch((err) => toast.error((err as Error).message || 'Duplicate failed'));
    },
    [toast]
  );

  const handleOpenLogDsa = useCallback(
    (item: A2zItem, statusOverride: 'Solved' | 'Stuck' = 'Solved') => {
      const uid = uidRef.current;
      if (statusOverride === 'Stuck') {
        if (!uid) {
          toast.error('Sign in to mark Stuck in DSA Tracker.');
          return;
        }
        void syncA2zItemToDsaTracker({
          uid,
          item,
          status: 'Stuck',
          weekId: `w${currentWeekIndex}`,
        }).then((res) => {
          if (res) {
            toast.info(`"${res.title}" marked Stuck & scheduled for 1/3/7/14d spaced revision!`);
          }
        });
        return;
      }

      const resolved = resolveA2zItemLinks(
        item,
        useA2zStore.getState().settings?.linkOverrides?.[item.id]
      );
      const section = A2Z_SHEET.sections.find((s) => s.id === item.sectionId);
      const { difficulty } = resolveA2zTrackerDifficulty(item, resolved);
      setDsaModalState({
        item,
        prefill: {
          title: item.title,
          link:
            resolved.leetcode.mode === 'verified' || resolved.leetcode.mode === 'override'
              ? resolved.leetcode.href
              : resolved.tuf.href,
          difficulty,
          topicTags: section ? [section.title] : [],
          status: statusOverride,
          weekId: `w${currentWeekIndex}`,
        },
      });
    },
    [currentWeekIndex, toast]
  );

  const registerSectionRef = useCallback((sectionId: string, el: HTMLElement | null) => {
    sectionElementsRef.current[sectionId] = el;
  }, []);

  const handleSaveDsaModal = async (input: LeetCodeInput) => {
    if (!user?.uid || !dsaModalState) {
      toast.error('Sign in to save to your DSA tracker.');
      return;
    }
    await syncA2zItemToDsaTracker({
      uid: user.uid,
      item: dsaModalState.item,
      status: input.status,
      weekId: input.weekId,
    });
    toast.success(
      input.status === 'Stuck'
        ? 'Marked as Stuck in DSA Tracker & scheduled for revisit.'
        : 'Logged in DSA Tracker!'
    );
  };

  const visibleSections = useMemo(() => {
    if (viewMode === 'focus') {
      const focused =
        A2Z_SHEET.sections.find((s) => s.id === activeSectionId) ??
        nextUp?.section ??
        A2Z_SHEET.sections[0];
      return focused ? [focused] : [];
    }
    return A2Z_SHEET.sections;
  }, [activeSectionId, nextUp?.section, viewMode]);

  const noteModalCurrent = noteModalItem
    ? progressBySection[noteModalItem.sectionId]?.items?.[noteModalItem.id]?.note ?? ''
    : '';

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    for (const lvl of filters.levels) {
      chips.push({
        key: `lvl-${lvl}`,
        label: `Level: ${lvl}`,
        onRemove: () => setFilters((f) => ({ ...f, levels: f.levels.filter((x) => x !== lvl) })),
      });
    }
    for (const st of filters.statuses) {
      chips.push({
        key: `st-${st}`,
        label: `Status: ${st}`,
        onRemove: () => setFilters((f) => ({ ...f, statuses: f.statuses.filter((x) => x !== st) })),
      });
    }
    for (const lt of filters.linkTypes) {
      const label =
        lt === 'lc-direct' ? 'LC Direct' : lt === 'lc-search' ? 'LC Search' : 'No Direct Link';
      chips.push({
        key: `lt-${lt}`,
        label,
        onRemove: () =>
          setFilters((f) => ({ ...f, linkTypes: f.linkTypes.filter((x) => x !== lt) })),
      });
    }
    if (filters.sectionId !== 'all') {
      const sec = A2Z_SHEET.sections.find((s) => s.id === filters.sectionId);
      chips.push({
        key: 'sec',
        label: `Section: ${sec?.title ?? filters.sectionId}`,
        onRemove: () => setFilters((f) => ({ ...f, sectionId: 'all' })),
      });
    }
    if (filters.query.trim()) {
      chips.push({
        key: 'q',
        label: `Search: "${filters.query.trim()}"`,
        onRemove: () => setFilters((f) => ({ ...f, query: '' })),
      });
    }
    if (originFilter !== 'all') {
      chips.push({
        key: 'origin',
        label: originFilter === 'mine' ? 'Mine (Custom)' : 'Official Only',
        onRemove: () => setOriginFilter('all'),
      });
    }
    if (platformFilter !== 'all') {
      const pLabel = A2Z_PLATFORMS.find((p) => p.id === platformFilter)?.label ?? platformFilter;
      chips.push({
        key: 'platform',
        label: `Platform: ${pLabel}`,
        onRemove: () => setPlatformFilter('all'),
      });
    }
    return chips;
  }, [filters, originFilter, platformFilter]);

  return (
    <AppShell>
      <div className="min-w-0 pb-16 md:pb-6">
        <Breadcrumbs
          items={[
            { label: 'Roadmap', to: '/roadmap' },
            { label: "Striver's A2Z Sheet" },
          ]}
        />

        <RoadmapModeSwitch />

        <div className="mb-4">
          <h1 className="font-hand text-[34px] font-bold leading-[1.08] text-nb-ink sm:text-[42px]">
            Striver&apos;s A2Z DSA Sheet
          </h1>
          <p className="mt-1 font-mono text-xs text-nb-ink-2">{A2Z_ATTRIBUTION}</p>
        </div>

        {/* Offline banner if disconnected (works cleanly from cached state) */}
        {offlineMode && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl border-2 border-amber-500/45 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              You are offline. Showing cached A2Z structure &amp; last synced progress.
            </span>
          </div>
        )}

        {/* Sync error state */}
        {error && (
          <Card accent="red" radius="md" padding="sm" className="mb-4">
            <div className="flex flex-wrap items-center gap-3">
              <Mascot mood="worried" size="sm" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-extrabold text-brand-red-deep dark:text-rose-200">
                  Sync warning
                </p>
                <p className="text-xs text-ink-muted">{error}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Header & Overall Progress Card */}
        <Card accent="red" radius="md" data-testid="a2z-header-card">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-3">
                {loading && Object.keys(progressBySection).length === 0 ? (
                  <Skeleton variant="circle" className="h-20 w-20" />
                ) : (
                  <ProgressRing
                    value={effectiveProgress.displayPercent}
                    size={84}
                    strokeWidth={8}
                    month={3}
                    sublabel={`${effectiveProgress.displayPercent}%`}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-heading text-lg font-bold text-nb-ink sm:text-xl">
                    Sheet Progress
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-nb-ink-2">
                    Step-by-step mastery across all 20 sections
                  </p>
                  <p
                    className="mt-1.5 font-display text-sm font-extrabold tabular-nums text-ink"
                    data-testid="a2z-overall-counter"
                  >
                    {effectiveProgress.displayDone} / {effectiveProgress.displayTotal} problems (
                    {effectiveProgress.displayPercent}%)
                    {!effectiveProgress.includeExtras && effectiveProgress.extraTotal > 0 && (
                      <span
                        className="ml-1.5 rounded-full border border-purple-500/35 bg-purple-50 px-2 py-0.5 text-xs font-extrabold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200"
                        data-testid="a2z-extra-counter-pill"
                      >
                        + {effectiveProgress.extraTotal} extra
                      </span>
                    )}
                    <span className="ml-2 text-xs font-semibold text-ink-muted">
                      · {overall.lecturesDone}/{overall.lecturesTotal} theory
                    </span>
                  </p>
                </div>
              </div>

              <ProgressBar
                value={effectiveProgress.displayDone}
                max={effectiveProgress.displayTotal}
                variant="poster"
                label="Overall A2Z Problem Mastery"
                showLabel
              />

              {/* Basic / Core / Pro small sticker counters */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-sage bg-[var(--tint-sage)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#1D4E2B] dark:text-[#BBF7D0]">
                  Basic {levelBreakdown.Basic.done}/{levelBreakdown.Basic.total}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-yellow bg-[var(--tint-yellow)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#6B4A00] dark:text-[#FDE68A]">
                  Core {levelBreakdown.Core.done}/{levelBreakdown.Core.total}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-nb-rose bg-[var(--tint-rose)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#8A2222] dark:text-[#FCA5A5]">
                  Pro {levelBreakdown.Pro.done}/{levelBreakdown.Pro.total}
                </span>
              </div>

              {/* Resume & Next Up action pills */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {nextUp && (
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={handleJumpNextUnsolved}
                    data-testid="a2z-header-next-up"
                  >
                    Next up: {nextUp.item.title}
                  </Button>
                )}
                {resumeTarget && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const g = resumeTarget.section.groups.find((grp) =>
                        grp.items.some((i) => i.id === resumeTarget.item.id)
                      );
                      jumpToTarget(resumeTarget.section.slug, g?.slug);
                    }}
                  >
                    Resume: {resumeTarget.item.title}
                  </Button>
                )}
              </div>
            </div>

            {/* Right panel: Pace Tracker & Target */}
            <div className="flex flex-col justify-between gap-3 rounded-[11px] border border-nb-border bg-nb-paper-2/60 p-3.5 lg:col-span-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                    <Clock className="h-3.5 w-3.5 text-brand-red" aria-hidden="true" />
                    Pace Estimator (14d window)
                  </span>
                  {pace.behindTarget && (
                    <Badge variant="yellow">
                      <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
                      Behind target
                    </Badge>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-ink">
                  You are at <span className="font-extrabold">{pace.percent}%</span> of the sheet.{' '}
                  {pace.projectedDateLabel ? (
                    <>
                      At your current pace ({pace.weeklyPace}/wk), you will finish on{' '}
                      <span className="font-extrabold text-brand-red-deep dark:text-amber-300">
                        {pace.projectedDateLabel}
                      </span>
                      .
                    </>
                  ) : (
                    <>Solve a problem to project your completion date.</>
                  )}
                </p>
              </div>

              <div className="space-y-2 border-t border-black/10 pt-2.5 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="flex items-center gap-2 font-bold text-ink">
                    <span>Weekly target:</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={paceInput}
                      onChange={(e) => setPaceInput(e.target.value)}
                      onBlur={() => {
                        const n = Number(paceInput);
                        if (Number.isFinite(n) && n >= 1) {
                          void updateA2zPaceTarget(user?.uid, n);
                        } else {
                          setPaceInput(String(paceTargetPerWeek));
                        }
                      }}
                      className="min-h-[38px] w-16 rounded-xl border-2 border-[#1F2430]/20 bg-white px-2 text-center text-base font-extrabold text-ink sm:text-xs dark:border-white/15 dark:bg-[#0D1322]"
                    />
                    <span className="text-ink-muted">/ week</span>
                  </label>
                  <span className="font-extrabold tabular-nums text-ink-muted">
                    {pace.solvedThisWeek} / {paceTargetPerWeek} this wk
                  </span>
                </div>
                <ProgressBar
                  value={pace.solvedThisWeek}
                  max={paceTargetPerWeek}
                  variant="month"
                  month={pace.behindTarget ? 2 : 5}
                  size="sm"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Search, View Switch & Filter Toolbar */}
        <div className="mt-4 space-y-2.5 rounded-poster border-2 border-[#1F2430]/15 bg-white/95 p-3 shadow-sticker-sm dark:border-white/15 dark:bg-[#141B30]/95">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            {/* Search Box (16px on mobile) */}
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                placeholder="Search any of 484 A2Z problems (e.g. two sum, kadane)..."
                aria-label="Search A2Z problems"
                data-testid="a2z-search-input"
                className="toy-inset min-h-[44px] w-full rounded-xl border-2 border-[#1F2430]/15 bg-white pl-9 pr-3 text-base text-ink placeholder:text-ink-muted/70 focus:border-brand-red focus:outline-none sm:text-sm dark:border-white/15 dark:bg-[#0D1322]"
              />
            </div>

            {/* View Switch, Add Problem & Expand/Collapse */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => openA2zAddModal({ mode: 'single' })}
                data-testid="a2z-add-my-problem-btn"
              >
                Add my problem
              </Button>

              <div
                role="group"
                aria-label="View mode"
                className="inline-flex rounded-xl border-2 border-[#1F2430]/15 bg-black/[0.03] p-1 dark:border-white/15 dark:bg-white/[0.04]"
              >
                {(['tree', 'compact', 'focus'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-pressed={viewMode === mode}
                    data-testid={`a2z-view-${mode}`}
                    className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-extrabold capitalize transition-colors ${
                      viewMode === mode
                        ? 'bg-brand-red text-white shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                data-testid="a2z-open-filters-btn"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#1F2430]/15 bg-white px-3 py-1.5 text-xs font-extrabold text-ink hover:bg-black/5 md:hidden dark:border-white/15 dark:bg-[#182036]"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterChips.length > 0 && (
                  <Badge variant="red">{activeFilterChips.length}</Badge>
                )}
              </button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<UnfoldVertical className="h-3.5 w-3.5" />}
                onClick={handleExpandAll}
              >
                Expand all
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<FoldVertical className="h-3.5 w-3.5" />}
                onClick={handleCollapseAll}
              >
                Collapse all
              </Button>
            </div>
          </div>

          {/* Desktop Quick Filter Pills */}
          <div className="hidden flex-wrap items-center gap-2 border-t border-black/10 pt-2.5 md:flex dark:border-white/10">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-ink-muted">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Filter:
            </span>

            {(['Basic', 'Core', 'Pro'] as const).map((lvl) => {
              const active = filters.levels.includes(lvl);
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({ ...f, levels: toggleArrayValue(f.levels, lvl) }))
                  }
                  aria-pressed={active}
                  data-testid={`a2z-filter-level-${lvl}`}
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#1F2430] bg-brand-red text-white'
                      : 'border-[#1F2430]/15 bg-white text-ink hover:bg-black/5 dark:border-white/15 dark:bg-[#182036]'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}

            {(['todo', 'done', 'bookmarked', 'has-note'] as const).map((st) => {
              const active = filters.statuses.includes(st);
              const label =
                st === 'todo'
                  ? 'Todo'
                  : st === 'done'
                    ? 'Done'
                    : st === 'bookmarked'
                      ? 'Bookmarked'
                      : 'Has Note';
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({ ...f, statuses: toggleArrayValue(f.statuses, st) }))
                  }
                  aria-pressed={active}
                  data-testid={`a2z-filter-status-${st}`}
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#1F2430] bg-sky-600 text-white'
                      : 'border-[#1F2430]/15 bg-white text-ink hover:bg-black/5 dark:border-white/15 dark:bg-[#182036]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {(['lc-direct', 'lc-search'] as const).map((lt) => {
              const active = filters.linkTypes.includes(lt);
              const label = lt === 'lc-direct' ? 'LC Direct' : 'LC Search Only';
              return (
                <button
                  key={lt}
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({ ...f, linkTypes: toggleArrayValue(f.linkTypes, lt) }))
                  }
                  aria-pressed={active}
                  data-testid={`a2z-filter-link-${lt}`}
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#1F2430] bg-amber-500 text-[#1F2430]'
                      : 'border-[#1F2430]/15 bg-white text-ink hover:bg-black/5 dark:border-white/15 dark:bg-[#182036]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            <select
              aria-label="Filter by section"
              value={filters.sectionId}
              onChange={(e) => setFilters((f) => ({ ...f, sectionId: e.target.value }))}
              className="min-h-[34px] rounded-full border border-[#1F2430]/20 bg-white px-3 py-1 text-xs font-bold text-ink dark:border-white/15 dark:bg-[#182036]"
            >
              <option value="all">All 20 sections</option>
              {A2Z_SHEET.sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOriginFilter((o) => (o === 'mine' ? 'all' : 'mine'))}
              aria-pressed={originFilter === 'mine'}
              data-testid="a2z-filter-origin-mine"
              className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-extrabold transition-colors ${
                originFilter === 'mine'
                  ? 'border-[#1F2430] bg-purple-600 text-white'
                  : 'border-purple-400/40 bg-purple-50 text-purple-900 hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-950/60 dark:text-purple-200'
              }`}
            >
              Mine
            </button>
            <button
              type="button"
              onClick={() => setOriginFilter((o) => (o === 'official' ? 'all' : 'official'))}
              aria-pressed={originFilter === 'official'}
              data-testid="a2z-filter-origin-official"
              className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                originFilter === 'official'
                  ? 'border-[#1F2430] bg-ink text-white dark:bg-white dark:text-ink'
                  : 'border-[#1F2430]/15 bg-white text-ink hover:bg-black/5 dark:border-white/15 dark:bg-[#182036]'
              }`}
            >
              Official
            </button>

            <select
              aria-label="Filter by platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              data-testid="a2z-filter-platform-select"
              className="min-h-[34px] rounded-full border border-[#1F2430]/20 bg-white px-3 py-1 text-xs font-bold text-ink dark:border-white/15 dark:bg-[#182036]"
            >
              <option value="all">All platforms</option>
              {A2Z_PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Removable Active Filter Chips + Count */}
          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-black/10 pt-2 dark:border-white/10">
              <span
                className="mr-1 text-xs font-extrabold text-ink-muted"
                data-testid="a2z-filter-count"
              >
                {totalFilteredMatches} matching item(s):
              </span>
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-brand-red/35 bg-month-1-tint px-2.5 py-0.5 text-xs font-bold text-brand-red-deep hover:bg-brand-red hover:text-white"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setOriginFilter('all');
                  setPlatformFilter('all');
                }}
                className="ml-1 inline-flex items-center gap-1 text-xs font-bold text-ink-muted underline hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Mobile Filter Bottom Sheet */}
        <BottomSheet
          open={mobileFilterOpen}
          onClose={() => setMobileFilterOpen(false)}
          title="Filter A2Z Problems"
        >
          <div className="space-y-4 pb-4">
            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                Difficulty Level
              </span>
              <div className="flex flex-wrap gap-2">
                {(['Basic', 'Core', 'Pro'] as const).map((lvl) => {
                  const active = filters.levels.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        setFilters((f) => ({ ...f, levels: toggleArrayValue(f.levels, lvl) }))
                      }
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-xs font-extrabold ${
                        active
                          ? 'border-[#1F2430] bg-brand-red text-white'
                          : 'border-[#1F2430]/20 bg-white text-ink dark:bg-[#182036]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                Status
              </span>
              <div className="flex flex-wrap gap-2">
                {(['todo', 'done', 'bookmarked', 'has-note'] as const).map((st) => {
                  const active = filters.statuses.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setFilters((f) => ({ ...f, statuses: toggleArrayValue(f.statuses, st) }))
                      }
                      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold capitalize ${
                        active
                          ? 'border-[#1F2430] bg-sky-600 text-white'
                          : 'border-[#1F2430]/20 bg-white text-ink dark:bg-[#182036]'
                      }`}
                    >
                      {st.replace('-', ' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                Link Availability
              </span>
              <div className="flex flex-wrap gap-2">
                {(['lc-direct', 'lc-search', 'none'] as A2zLinkTypeFilter[]).map((lt) => {
                  const active = filters.linkTypes.includes(lt);
                  const label =
                    lt === 'lc-direct'
                      ? 'LeetCode Direct'
                      : lt === 'lc-search'
                        ? 'Search Only'
                        : 'No LC Direct';
                  return (
                    <button
                      key={lt}
                      type="button"
                      onClick={() =>
                        setFilters((f) => ({ ...f, linkTypes: toggleArrayValue(f.linkTypes, lt) }))
                      }
                      className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold ${
                        active
                          ? 'border-[#1F2430] bg-amber-500 text-[#1F2430]'
                          : 'border-[#1F2430]/20 bg-white text-ink dark:bg-[#182036]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wide text-ink-muted">
                Origin &amp; Platform
              </span>
              <div className="flex flex-wrap gap-2">
                {(['all', 'mine', 'official'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOriginFilter(o)}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-extrabold capitalize ${
                      originFilter === o
                        ? 'border-[#1F2430] bg-purple-600 text-white'
                        : 'border-[#1F2430]/20 bg-white text-ink dark:bg-[#182036]'
                    }`}
                  >
                    {o === 'all' ? 'All Items' : o === 'mine' ? 'Mine (Custom)' : 'Official Only'}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter by platform mobile"
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#1F2430]/20 bg-white px-3 text-base font-bold text-ink dark:border-white/15 dark:bg-[#182036]"
              >
                <option value="all">All platforms</option>
                {A2Z_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilters(DEFAULT_FILTERS);
                  setOriginFilter('all');
                  setPlatformFilter('all');
                }}
              >
                Reset
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setMobileFilterOpen(false)}
              >
                Show {filtersActive ? totalFilteredMatches : effectiveProgress.displayTotal} results
              </Button>
            </div>
          </div>
        </BottomSheet>

        {/* Main Body: Sticky Left Section Rail + Sheet Column */}
        <div className="mt-5 lg:flex lg:items-start lg:gap-6">
          <A2zSectionRail
            sections={A2Z_SHEET.sections}
            sectionSummaries={sectionSummaryMap}
            activeSectionId={activeSectionId}
            onJumpToSection={handleJumpToSectionRail}
            onJumpNextUnsolved={handleJumpNextUnsolved}
            hasNextUnsolved={Boolean(nextUp)}
          />

          <div className="min-w-0 flex-1 space-y-5">
            {!filtersActive && (
              <A2zMyProblemsSummary
                sheet={A2Z_SHEET}
                customBySection={customBySection}
                extraTotalCount={effectiveProgress.extraTotal}
                extraSolvedCount={effectiveProgress.extraDone}
                onAddProblem={() => openA2zAddModal({ mode: 'single' })}
                onLoadAll={() => void loadAllCustomSectionsOnce(user?.uid)}
                onEditItem={handleEditCustom}
              />
            )}

            {filtersActive ? (
              /* Search / Filtered Grouped Results View (Official + Custom) */
              totalFilteredMatches === 0 ? (
                <Card accent="none" radius="md">
                  <div className="flex flex-col items-center gap-3 py-6 text-center">
                    <Mascot mood="thinking" size="lg" />
                    <h2 className="font-display text-lg font-extrabold text-ink">
                      No matching problems found
                    </h2>
                    <p className="max-w-md text-xs text-ink-muted">
                      Try clearing a filter chip or searching with fewer keywords.
                    </p>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setFilters(DEFAULT_FILTERS);
                        setOriginFilter('all');
                        setPlatformFilter('all');
                      }}
                    >
                      Reset all filters
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="space-y-4" data-testid="a2z-filtered-results">
                  {filteredCustomGroups.map(({ section, items }) => (
                    <Card key={`custom-${section.id}`} accent="month4" radius="md">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-base font-extrabold text-ink">
                          {section.title} · My Problems
                        </h2>
                        <Badge variant="info">{items.length} mine</Badge>
                      </div>
                      <div role="list" className="space-y-2">
                        {items.map((item) => (
                          <A2zCustomRow
                            key={item.id}
                            item={item}
                            compact={viewMode === 'compact'}
                            onToggleDone={handleToggleCustomDone}
                            onToggleBookmark={handleToggleCustomBookmark}
                            onOpenNote={setCustomNoteItem}
                            onEdit={handleEditCustom}
                            onMove={handleMoveCustom}
                            onLogDsa={handleLogCustomDsa}
                            onSetStatus={handleSetCustomStatus}
                            onDuplicate={handleDuplicateCustom}
                            onDelete={setDeleteCustomPrompt}
                          />
                        ))}
                      </div>
                    </Card>
                  ))}

                  {filteredResults?.groups.map(({ section, matches }) => (
                    <Card key={section.id} accent="red" radius="md">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-base font-extrabold text-ink">
                          {section.title}
                        </h2>
                        <Badge variant="info">{matches.length} matched</Badge>
                      </div>
                      <div role="list" className="space-y-2">
                        {matches.map(({ item, groupTitle }) => (
                          <div key={item.id} className="space-y-1">
                            {groupTitle && (
                              <span className="block px-1 text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                                {groupTitle}
                              </span>
                            )}
                            <A2zRow
                              item={item}
                              compact={viewMode === 'compact'}
                              matchedQuestion={matchedByItemId.get(item.id) ?? null}
                              onToggleDone={handleToggleItemDoneWithTracker}
                              onToggleBookmark={handleToggleBookmark}
                              onOpenNote={setNoteModalItem}
                              onOpenEditLinks={setEditLinksItem}
                              onOpenExtraLinks={handleOpenExtraLinks}
                              onLogDsa={handleOpenLogDsa}
                              onQuickSyncFromTracker={handleQuickSyncFromTracker}
                              onResetItem={handleResetItem}
                              onOpenLink={handleOpenLink}
                            />
                          </div>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              )
            ) : (
              /* Full Section -> Group -> Row Accordion Tree (Memoized Sections & Lazy-Mounted Groups) */
              <div className="space-y-5" data-testid="a2z-section-list">
                {visibleSections.map((section) => (
                  <A2zSectionCard
                    key={section.id}
                    uid={user?.uid}
                    section={section}
                    collapsedSet={collapsedSet}
                    compact={viewMode === 'compact'}
                    matchedByItemId={matchedByItemId}
                    registerSectionRef={registerSectionRef}
                    onToggleGroup={handleToggleGroup}
                    onToggleDone={handleToggleItemDoneWithTracker}
                    onToggleBookmark={handleToggleBookmark}
                    onOpenNote={setNoteModalItem}
                    onOpenEditLinks={setEditLinksItem}
                    onOpenExtraLinks={handleOpenExtraLinks}
                    onLogDsa={handleOpenLogDsa}
                    onQuickSyncFromTracker={handleQuickSyncFromTracker}
                    onResetItem={handleResetItem}
                    onOpenLink={handleOpenLink}
                    onAddCustomProblem={handleAddCustomProblem}
                    onToggleCustomDone={handleToggleCustomDone}
                    onToggleCustomBookmark={handleToggleCustomBookmark}
                    onOpenCustomNote={setCustomNoteItem}
                    onEditCustom={handleEditCustom}
                    onMoveCustom={handleMoveCustom}
                    onLogCustomDsa={handleLogCustomDsa}
                    onSetCustomStatus={handleSetCustomStatus}
                    onDuplicateCustom={handleDuplicateCustom}
                    onDeleteCustom={setDeleteCustomPrompt}
                  />
                ))}
              </div>
            )}

            {/* Mini Analytics Block */}
            <A2zAnalyticsBlock sheet={A2Z_SHEET} progressBySection={deferredProgress} />

            {/* Cross-link back to 24-week roadmap */}
            <div className="flex items-center justify-between rounded-2xl border border-[#1F2430]/15 bg-white/80 px-4 py-3 text-xs dark:border-white/10 dark:bg-[#141B30]/80">
              <span className="font-semibold text-ink-muted">
                Want to check weekly tasks alongside DSA?
              </span>
              <Link
                to="/roadmap"
                className="inline-flex items-center gap-1 font-extrabold text-brand-red hover:underline"
              >
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                Back to 24-Week Plan
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Floating "Jump to next unsolved" dock above mobile bottom tab bar (avoids desktop rail & QuickAddFab overlap) */}
      {nextUp && (
        <div
          data-a2z-bottom-dock="true"
          className="fixed inset-x-0 bottom-[calc(4.05rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-start gap-2 border-t-2 border-[#1F2430]/15 bg-[#FDF7F7] px-3 py-2 pr-20 shadow-[0_-4px_12px_rgba(15,23,42,0.06)] dark:border-white/15 dark:bg-[#0B0F1A] lg:hidden"
        >
          <button
            type="button"
            onClick={handleJumpNextUnsolved}
            data-testid="a2z-floating-next-unsolved"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-[#1F2430] bg-brand-gold px-3.5 py-2 font-display text-xs font-extrabold text-[#1F2430] shadow-[0_3px_0_0_#1F2430] transition-transform active:translate-y-0.5"
          >
            <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="max-w-[200px] truncate">
              Jump to next unsolved
            </span>
          </button>
        </div>
      )}

      {/* One-tap "Also log in DSA tracker" prompt for verified LeetCode problems */}
      {autoLogPromptItem && (
        <div
          role="dialog"
          aria-label="Log in DSA tracker"
          data-testid="a2z-autolog-prompt"
          className="fixed bottom-[calc(12.2rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-[calc(100%-24px)] max-w-lg -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#1F2430] bg-white px-4 py-3 text-xs font-bold text-ink shadow-sticker dark:border-amber-400/60 dark:bg-[#141B30] md:bottom-20"
        >
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-extrabold text-ink">
              Also log in DSA tracker?
            </p>
            <p className="truncate text-[11px] font-medium text-ink-muted">
              {autoLogPromptItem.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setAutoLogPromptItem(null)}
            >
              Not now
            </Button>
            <Button
              type="button"
              size="sm"
              variant="gold"
              data-testid="a2z-autolog-confirm-btn"
              onClick={async () => {
                const targetItem = autoLogPromptItem;
                setAutoLogPromptItem(null);
                if (!targetItem || !user?.uid) return;
                const res = await syncA2zItemToDsaTracker({
                  uid: user.uid,
                  item: targetItem,
                  status: 'Solved',
                  weekId: `w${currentWeekIndex}`,
                });
                if (res) {
                  toast.success(
                    res.estimated
                      ? `Logged "${res.title}" (difficulty estimated) in DSA Tracker!`
                      : `Logged "${res.title}" in DSA Tracker!`
                  );
                }
              }}
            >
              Also log in DSA tracker
            </Button>
          </div>
        </div>
      )}

      {/* Untick confirmation modal — never delete tracker entry silently */}
      <Modal
        open={Boolean(untickTrackerPrompt)}
        onClose={() => setUntickTrackerPrompt(null)}
        title="Keep linked DSA Tracker entry?"
        description="Unticking an A2Z problem never deletes your DSA Tracker progress automatically."
        size="sm"
      >
        {untickTrackerPrompt && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-ink-muted">
              <strong className="text-ink">{untickTrackerPrompt.question.title}</strong> is still
              marked Solved in your DSA Tracker. What would you like to do?
            </p>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="primary"
                onClick={() => setUntickTrackerPrompt(null)}
                data-testid="a2z-untick-keep-btn"
              >
                Keep as Solved in DSA Tracker
              </Button>
              <Button
                type="button"
                variant="gold"
                onClick={async () => {
                  const target = untickTrackerPrompt;
                  setUntickTrackerPrompt(null);
                  await unlinkOrUpdateTrackerOnA2zUntick({
                    uid: user?.uid,
                    item: target.item,
                    action: 'revisit',
                    linkedQuestion: target.question,
                  });
                  toast.info(`Marked "${target.question.title}" as Revisit in DSA Tracker.`);
                }}
              >
                Mark as Revisit (1/3/7/14d schedule)
              </Button>
              <Button
                type="button"
                variant="outline"
                className="border-rose-500 text-rose-700 hover:bg-rose-50 dark:text-rose-300"
                onClick={async () => {
                  const target = untickTrackerPrompt;
                  setUntickTrackerPrompt(null);
                  await unlinkOrUpdateTrackerOnA2zUntick({
                    uid: user?.uid,
                    item: target.item,
                    action: 'delete',
                    linkedQuestion: target.question,
                  });
                  toast.info(`Removed "${target.question.title}" from DSA Tracker.`);
                }}
              >
                Delete from DSA Tracker
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 5-second Undo Bars after ticking official problem or adding/deleting custom problem */}
      <A2zUndoToast uid={user?.uid} onError={toast.error} />
      <A2zCustomUndoToast uid={user?.uid} onError={toast.error} />

      {/* Custom problem delete confirm modal */}
      <Modal
        open={Boolean(deleteCustomPrompt)}
        onClose={() => setDeleteCustomPrompt(null)}
        title="Delete custom problem?"
        description="You can undo this for 5 seconds right after deleting."
        size="sm"
      >
        {deleteCustomPrompt && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-ink-muted">
              Remove <strong className="text-ink">{deleteCustomPrompt.title}</strong> from your A2Z custom problems?
            </p>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="primary"
                data-testid="a2z-delete-custom-keep-tracker-btn"
                onClick={() => {
                  const target = deleteCustomPrompt;
                  setDeleteCustomPrompt(null);
                  void deleteCustomA2zItemAction(user?.uid, target, {
                    deleteTrackerEntry: false,
                    onError: toast.error,
                  });
                }}
              >
                {deleteCustomPrompt.loggedQuestionId
                  ? 'Delete here (Keep in DSA Tracker)'
                  : 'Delete problem'}
              </Button>
              {deleteCustomPrompt.loggedQuestionId && (
                <Button
                  type="button"
                  variant="outline"
                  className="border-rose-500 text-rose-700 hover:bg-rose-50 dark:text-rose-300"
                  onClick={() => {
                    const target = deleteCustomPrompt;
                    setDeleteCustomPrompt(null);
                    void deleteCustomA2zItemAction(user?.uid, target, {
                      deleteTrackerEntry: true,
                      onError: toast.error,
                    });
                  }}
                >
                  Delete here AND from DSA Tracker
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={() => setDeleteCustomPrompt(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Custom problem approach & notes sheet */}
      <A2zCustomNoteSheet
        item={customNoteItem}
        onClose={() => setCustomNoteItem(null)}
        onSave={async (patch) => {
          if (!customNoteItem) return;
          await saveCustomA2zItem(
            user?.uid,
            {
              ...customNoteItem,
              solvedOn: customNoteItem.solvedOn ?? undefined,
              ...patch,
            },
            { onError: toast.error, suppressUndo: true }
          );
          toast.success('Approach & notes saved!');
        }}
      />

      {/* Official item alternative solution links modal */}
      <A2zExtraLinksModal
        item={extraLinksItem}
        links={extraLinksItem ? settings?.extraLinks?.[extraLinksItem.id] ?? [] : []}
        onClose={() => setExtraLinksItem(null)}
        onAdd={async (link) => {
          if (!extraLinksItem) return;
          await addExtraLinkToOfficialItem(user?.uid, extraLinksItem.id, link);
          toast.success('Solution link attached!');
        }}
        onRemove={async (url) => {
          if (!extraLinksItem) return;
          await removeExtraLinkFromOfficialItem(user?.uid, extraLinksItem.id, url);
          toast.info('Solution link removed.');
        }}
      />

      {/* Note Bottom Sheet / Modal */}
      <A2zNoteModal
        item={noteModalItem}
        initialNote={noteModalCurrent}
        onClose={() => setNoteModalItem(null)}
        onSave={async (note) => {
          if (!noteModalItem) return;
          await saveA2zNote(user?.uid, noteModalItem, note, toast.error);
        }}
      />

      {/* Edit Links Modal */}
      <A2zEditLinksModal
        item={editLinksItem}
        currentOverride={editLinksItem ? settings?.linkOverrides?.[editLinksItem.id] : undefined}
        onClose={() => setEditLinksItem(null)}
        onSave={async (override) => {
          if (!editLinksItem) return;
          await saveA2zLinkOverrideAction(user?.uid, editLinksItem.id, override);
          toast.success('Links updated!');
        }}
        onReset={async () => {
          if (!editLinksItem) return;
          await saveA2zLinkOverrideAction(user?.uid, editLinksItem.id, {});
          toast.info('Reset links to default');
        }}
      />

      {/* DSA Tracker Logging / Mark as Stuck Modal */}
      <DsaFormModal
        open={Boolean(dsaModalState)}
        onClose={() => setDsaModalState(null)}
        onSave={handleSaveDsaModal}
        prefillQuestion={dsaModalState?.prefill ?? null}
        existingQuestions={questions}
        defaultWeekId={`w${currentWeekIndex}`}
      />
    </AppShell>
  );
}
