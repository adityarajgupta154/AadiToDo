import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  History,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { Badge, Button, Card, DifficultyIllustration, FlipCard3D, ScrollRow, Skeleton, useToast } from '@/components/ui';
import { WEEK_DSA_TOPICS } from '@/data/dailyBriefing';
import {
  getLeetCodeTopicFallbackUrl,
  getProblemUrl,
  PRACTICE_TOPICS,
  toLeetCodeTopicSlug,
  type CuratedProblem,
  type ProblemDifficulty,
} from '@/data/leetcodeProblems';
import { useAuth } from '@/features/auth/useAuth';
import {
  DsaFormModal,
  type DsaFormPrefill,
} from '@/features/dsa/components/DsaFormModal';
import { DIFFICULTY_BADGE } from '@/features/dsa/dsaConstants';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { MOTION_VARIANTS, SPRING_CONFIGS } from '@/utils/motion';
import {
  addLeetCodeQuestion,
  updateLeetCodeQuestion,
  type LeetCodeInput,
} from '@/lib/firestoreService';
import type { LeetCodeQuestionDoc } from '@/types';
import {
  computeTopicSolvedStats,
  findTrackedMatch,
  getProblemsForTopic,
  getRecentPracticeTopics,
  matchTopicSuggestions,
  pickProblemForMe,
  resolveExactTopic,
  saveRecentPracticeTopic,
} from '@/utils/practiceFinder';
import { formatDateKey } from '@/utils/progress';

interface PracticeFinderContentProps {
  initialTopic?: string;
}

const DIFFICULTIES: ProblemDifficulty[] = ['Easy', 'Medium', 'Hard'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function PracticeFinderContent({ initialTopic }: PracticeFinderContentProps) {
  const { user } = useAuth();
  const { questions, loading } = useLeetCode();
  const { currentWeekIndex } = useRoadmapMetrics();
  const toast = useToast();
  const reduced = usePrefersReducedMotion();

  const defaultTopic = useMemo(() => {
    if (initialTopic) {
      const matched = matchTopicSuggestions(initialTopic)[0];
      return matched ? matched.name : initialTopic;
    }
    return 'Array';
  }, [initialTopic]);

  const [queryInput, setQueryInput] = useState(defaultTopic);
  const [activeTopic, setActiveTopic] = useState(defaultTopic);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [recentTopics, setRecentTopics] = useState<string[]>(() => getRecentPracticeTopics());

  // Display state
  const [mobileTab, setMobileTab] = useState<ProblemDifficulty>('Easy');
  const [visibleLimit, setVisibleLimit] = useState<Record<ProblemDifficulty, number>>({
    Easy: 5,
    Medium: 5,
    Hard: 5,
  });
  const [shuffledOrder, setShuffledOrder] = useState<Record<ProblemDifficulty, CuratedProblem[] | null>>({
    Easy: null,
    Medium: null,
    Hard: null,
  });
  const [shuffleSpins, setShuffleSpins] = useState<Record<ProblemDifficulty, number>>({
    Easy: 0,
    Medium: 0,
    Hard: 0,
  });
  const [recommendedPath, setRecommendedPath] = useState(false);
  const [pickedItem, setPickedItem] = useState<{ problem: CuratedProblem; reason: string } | null>(
    null
  );
  const [computing, setComputing] = useState(false);
  const [requestedNote, setRequestedNote] = useState(false);

  // Tracker modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTracked, setEditingTracked] = useState<LeetCodeQuestionDoc | null>(null);
  const [prefillData, setPrefillData] = useState<DsaFormPrefill | null>(null);
  const [markingSlug, setMarkingSlug] = useState<string | null>(null);
  const [flippedSlugs, setFlippedSlugs] = useState<Record<string, boolean>>({});

  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [prevInitialTopic, setPrevInitialTopic] = useState(initialTopic);
  if (initialTopic !== prevInitialTopic) {
    setPrevInitialTopic(initialTopic);
    if (initialTopic) {
      const matched = resolveExactTopic(initialTopic) ?? matchTopicSuggestions(initialTopic)[0];
      const resolvedName = matched ? matched.name : initialTopic;
      setQueryInput(resolvedName);
      setActiveTopic(resolvedName);
    }
  }

  // Close autocomplete on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => matchTopicSuggestions(queryInput), [queryInput]);
  const resolvedTopicMeta = useMemo(() => resolveExactTopic(activeTopic), [activeTopic]);

  const selectTopic = (topicName: string) => {
    const clean = topicName.trim();
    if (!clean) return;
    setComputing(true);
    const exact = resolveExactTopic(clean);
    const finalTopic = exact ? exact.name : clean;
    setQueryInput(finalTopic);
    setActiveTopic(finalTopic);
    setDropdownOpen(false);
    setVisibleLimit({ Easy: 5, Medium: 5, Hard: 5 });
    setShuffledOrder({ Easy: null, Medium: null, Hard: null });
    setPickedItem(null);
    setRequestedNote(false);
    setRecentTopics(saveRecentPracticeTopic(finalTopic));
    window.setTimeout(() => setComputing(false), 120);
  };

  const rawBuckets = useMemo(
    () =>
      resolvedTopicMeta
        ? getProblemsForTopic(resolvedTopicMeta.name)
        : { Easy: [], Medium: [], Hard: [] },
    [resolvedTopicMeta]
  );

  const displayBuckets = useMemo(() => {
    const pick = (diff: ProblemDifficulty) => {
      const base = shuffledOrder[diff] ?? rawBuckets[diff];
      if (!recommendedPath) return base;
      // Unsolved first in recommended path
      return [...base].sort((a, b) => {
        const aSolved = findTrackedMatch(a, questions)?.status === 'Solved' ? 1 : 0;
        const bSolved = findTrackedMatch(b, questions)?.status === 'Solved' ? 1 : 0;
        return aSolved - bSolved;
      });
    };
    return {
      Easy: pick('Easy'),
      Medium: pick('Medium'),
      Hard: pick('Hard'),
    };
  }, [rawBuckets, shuffledOrder, recommendedPath, questions]);

  const nextRecommendedSlug = useMemo(() => {
    if (!recommendedPath) return null;
    for (const diff of DIFFICULTIES) {
      const nextUnsolved = displayBuckets[diff].find(
        (p) => findTrackedMatch(p, questions)?.status !== 'Solved'
      );
      if (nextUnsolved) return nextUnsolved.slug;
    }
    return null;
  }, [recommendedPath, displayBuckets, questions]);

  const topicStats = useMemo(
    () => computeTopicSolvedStats(resolvedTopicMeta?.name ?? activeTopic, questions),
    [resolvedTopicMeta?.name, activeTopic, questions]
  );

  const fallbackSlug = useMemo(
    () => (resolvedTopicMeta ? resolvedTopicMeta.leetcodeSlug : toLeetCodeTopicSlug(activeTopic)),
    [resolvedTopicMeta, activeTopic]
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDropdownOpen(true);
      setHighlightedIdx((prev) =>
        suggestions.length ? (prev + 1) % suggestions.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDropdownOpen(true);
      setHighlightedIdx((prev) =>
        suggestions.length ? (prev - 1 + suggestions.length) % suggestions.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (dropdownOpen && suggestions[highlightedIdx]) {
        selectTopic(suggestions[highlightedIdx].name);
      } else if (suggestions.length === 1) {
        selectTopic(suggestions[0].name);
      } else {
        selectTopic(queryInput);
      }
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  const handleOpenAddToTracker = (problem: CuratedProblem) => {
    const existing = findTrackedMatch(problem, questions);
    if (existing) {
      setEditingTracked(existing);
      setPrefillData(null);
      setModalOpen(true);
      toast.info(`"${problem.title}" is already in your DSA tracker — opening edit view.`);
      return;
    }
    setEditingTracked(null);
    setPrefillData({
      title: problem.title,
      number: problem.number,
      link: getProblemUrl(problem.slug),
      difficulty: problem.difficulty,
      topicTags: problem.topics,
      weekId: `w${currentWeekIndex}`,
      status: '',
    });
    setModalOpen(true);
  };

  const handleMarkSolved = async (problem: CuratedProblem) => {
    if (!user) return;
    const todayKey = formatDateKey(new Date());
    const existing = findTrackedMatch(problem, questions);
    setMarkingSlug(problem.slug);

    try {
      if (existing) {
        await updateLeetCodeQuestion(user.uid, existing.id, {
          title: existing.title,
          link: existing.link || getProblemUrl(problem.slug),
          number: existing.number ?? problem.number,
          difficulty: existing.difficulty,
          topicTags: existing.topicTags.length ? existing.topicTags : problem.topics,
          status: 'Solved',
          attempts: existing.attempts || 1,
          timeTakenMin: existing.timeTakenMin || 25,
          approachNotes: existing.approachNotes,
          complexity: existing.complexity,
          weekId: existing.weekId || `w${currentWeekIndex}`,
          solvedAt: todayKey,
        });
        toast.success(`Updated "${problem.title}" to Solved!`);
      } else {
        await addLeetCodeQuestion(user.uid, {
          title: problem.title,
          link: getProblemUrl(problem.slug),
          number: problem.number,
          difficulty: problem.difficulty,
          topicTags: problem.topics,
          status: 'Solved',
          attempts: 1,
          timeTakenMin: 25,
          approachNotes: '',
          complexity: '',
          weekId: `w${currentWeekIndex}`,
          solvedAt: todayKey,
        });
        toast.success(`Marked "${problem.title}" Solved & logged to W${currentWeekIndex}!`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not mark solved.');
    } finally {
      setMarkingSlug(null);
    }
  };

  const handleSaveModal = async (input: LeetCodeInput) => {
    if (!user) return;
    if (editingTracked) {
      await updateLeetCodeQuestion(user.uid, editingTracked.id, input);
      toast.success('DSA entry updated!');
    } else {
      await addLeetCodeQuestion(user.uid, input);
      toast.success('Question added to DSA tracker!');
    }
  };

  const handlePickForMe = () => {
    const currentWeekTopic = WEEK_DSA_TOPICS[`w${currentWeekIndex}`] ?? activeTopic;
    const targetTopic = resolvedTopicMeta?.name ?? matchTopicSuggestions(currentWeekTopic)[0]?.name ?? 'Array';
    const picked = pickProblemForMe(targetTopic, questions);
    if (!picked) {
      toast.info(`No unsolved curated problems found for ${targetTopic}.`);
      return;
    }
    setPickedItem(picked);
    if (targetTopic !== activeTopic && !resolvedTopicMeta) {
      selectTopic(targetTopic);
    }
  };

  const renderProblemCard = (problem: CuratedProblem, idx: number) => {
    const tracked = findTrackedMatch(problem, questions);
    const isSolved = tracked?.status === 'Solved';
    const isRevisit = tracked?.status === 'Revisit' || tracked?.status === 'Stuck';
    const isNextRecommended = nextRecommendedSlug === problem.slug;
    const isFlipped = Boolean(flippedSlugs[problem.slug]);
    const toggleFlip = () =>
      setFlippedSlugs((prev) => ({ ...prev, [problem.slug]: !prev[problem.slug] }));

    const cardBorder = isNextRecommended
      ? 'border-brand-gold bg-month-2-tint/75 ring-2 ring-brand-gold/50'
      : isSolved
        ? 'border-[#B7E4BC] bg-month-5-tint/55'
        : 'border-poster-border/70 bg-white dark:bg-[#151a26]';

    const frontFace = (
      <div className={`flex flex-col justify-between gap-2.5 rounded-poster-sm border p-3 text-xs transition-shadow hover:shadow-md ${cardBorder}`}>
        <div>
          <div className="flex flex-wrap items-start justify-between gap-1.5">
            <div className="font-display text-xs font-extrabold leading-snug text-ink sm:text-[13px]">
              #{problem.number} {problem.title}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {problem.premium && (
                <span title="LeetCode Premium required" className="text-[#D97706]">
                  <Lock className="h-3.5 w-3.5" aria-label="Premium problem" />
                </span>
              )}
              <Badge variant={DIFFICULTY_BADGE[problem.difficulty]}>
                <DifficultyIllustration difficulty={problem.difficulty} size={14} />
                {problem.difficulty}
              </Badge>
            </div>
          </div>

          {/* Status & Curated List Badges */}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {isNextRecommended && <Badge variant="gold">Next Recommended</Badge>}
            {isSolved && (
              <motion.span
                variants={reduced ? undefined : MOTION_VARIANTS.stampSlam}
                initial={reduced ? false : 'hidden'}
                animate="visible"
                className="inline-flex"
              >
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  <span>Already solved</span>
                </Badge>
              </motion.span>
            )}
            {isRevisit && (
              <Badge variant="warning">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>{tracked?.status}</span>
              </Badge>
            )}
            {problem.list?.map((l) => (
              <Badge key={l} variant="red">
                {l}
              </Badge>
            ))}
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1">
            {problem.topics.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-ink-muted dark:bg-white/10"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1.5 sm:flex sm:flex-wrap sm:items-center">
          <a
            href={getProblemUrl(problem.slug)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${problem.title} on LeetCode`}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-poster-border bg-poster-pink/55 px-3 py-1.5 text-xs font-bold text-brand-red-deep hover:bg-month-1-tint sm:min-h-[34px] sm:px-2.5 sm:text-[11px]"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">LeetCode</span>
          </a>

          <Button
            size="sm"
            variant="outline"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={toggleFlip}
            aria-label={`Flip ${problem.title} notes`}
            className="min-h-[44px] sm:min-h-[34px]"
          >
            Notes / Flip
          </Button>

          {!isSolved && (
            <Button
              size="sm"
              variant="primary"
              loading={markingSlug === problem.slug}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => void handleMarkSolved(problem)}
              className="col-span-2 min-h-[44px] w-full sm:col-span-1 sm:min-h-[34px] sm:w-auto"
            >
              Mark Solved
            </Button>
          )}
        </div>
      </div>
    );

    const backFace = (
      <div className={`flex min-h-[172px] flex-col justify-between gap-2.5 rounded-poster-sm border p-3 text-xs ${cardBorder}`}>
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-extrabold text-brand-red-deep">
              Approach &amp; Tracker
            </span>
            <button
              type="button"
              onClick={toggleFlip}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-poster-border px-2 text-[11px] font-bold text-ink hover:bg-poster-pink/40"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Front
            </button>
          </div>
          <p className="mt-1.5 font-semibold text-ink">
            #{problem.number} {problem.title}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
            {tracked?.approachNotes
              ? tracked.approachNotes
              : `Key pattern: ${problem.topics.slice(0, 3).join(' + ')} (${problem.difficulty}). Track edge cases and time/space complexity in your tracker.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={() => handleOpenAddToTracker(problem)}
            aria-label={tracked ? `Edit ${problem.title} in tracker` : `Add ${problem.title} to tracker`}
            className="min-h-[40px] flex-1 sm:min-h-[34px]"
          >
            {tracked ? 'Edit Note' : 'Add to tracker'}
          </Button>
          {!isSolved && (
            <Button
              size="sm"
              variant="primary"
              loading={markingSlug === problem.slug}
              onClick={() => void handleMarkSolved(problem)}
              className="min-h-[40px] sm:min-h-[34px]"
            >
              Solved
            </Button>
          )}
        </div>
      </div>
    );

    return (
      <motion.div
        key={problem.slug}
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(idx * 0.03, 0.2), duration: 0.18 }}
      >
        <FlipCard3D flipped={isFlipped} front={frontFace} back={backFace} />
      </motion.div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Search + Autocomplete + Quick Chips */}
      <Card accent="red" radius="md">
        <div ref={searchContainerRef} className="relative">
          <label htmlFor="practice-topic-search" className="sr-only">
            Search DSA topic
          </label>
          <div className="relative flex flex-col gap-2 xs:flex-row xs:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-red"
                aria-hidden="true"
              />
              <input
                id="practice-topic-search"
                type="text"
                role="combobox"
                aria-expanded={dropdownOpen}
                aria-controls="topic-autocomplete-list"
                aria-activedescendant={
                  dropdownOpen && suggestions[highlightedIdx]
                    ? `topic-opt-${suggestions[highlightedIdx].leetcodeSlug}`
                    : undefined
                }
                value={queryInput}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQueryInput(e.target.value);
                  setDropdownOpen(true);
                  setHighlightedIdx(0);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder='Search topic (e.g. "Array", "dp", "Graph")...'
                className="min-h-[48px] w-full rounded-2xl border-2 border-poster-border bg-white py-3 pl-11 pr-4 text-base font-semibold text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => selectTopic(queryInput)}
              className="min-h-[48px] w-full xs:w-auto"
            >
              Search
            </Button>
          </div>

          {dropdownOpen && suggestions.length > 0 && (
            <ul
              id="topic-autocomplete-list"
              role="listbox"
              className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-poster-sm border border-poster-border bg-white p-1.5 shadow-poster"
            >
              {suggestions.map((item, idx) => (
                <li
                  key={item.leetcodeSlug}
                  id={`topic-opt-${item.leetcodeSlug}`}
                  role="option"
                  aria-selected={idx === highlightedIdx}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectTopic(item.name);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold sm:text-xs ${
                      idx === highlightedIdx
                        ? 'bg-month-1-tint text-brand-red-deep'
                        : 'text-ink hover:bg-gray-100'
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className="text-[11px] text-ink-muted">
                      {item.aliases.slice(0, 2).join(', ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Searches */}
        {recentTopics.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-ink-muted">
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              Recent:
            </span>
            {recentTopics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => selectTopic(t)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-black/10 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-ink hover:border-poster-border hover:bg-month-1-tint sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[inherit]"
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Quick Topic Chips (Horizontal ScrollRow) */}
        <div className="mt-3">
          <ScrollRow ariaLabel="Quick DSA topic chips">
            {PRACTICE_TOPICS.map((t) => {
              const isSelected = activeTopic.toLowerCase() === t.name.toLowerCase();
              return (
                <button
                  key={t.leetcodeSlug}
                  type="button"
                  onClick={() => selectTopic(t.name)}
                  className={`inline-flex min-h-[44px] shrink-0 snap-start items-center rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:min-h-[36px] sm:py-1.5 ${
                    isSelected
                      ? 'bg-ribbon-red text-white shadow-sm'
                      : 'border border-poster-border/60 bg-poster-pink/45 text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
          </ScrollRow>
        </div>
      </Card>

      {/* Prominent Topic Stats + "Pick for me" Highlight Card */}
      <Card accent="gold" tinted radius="md" padding="md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-extrabold text-ink">
                {resolvedTopicMeta?.name ?? activeTopic}
              </h2>
              <Badge variant="success">{topicStats.easy} Easy</Badge>
              <Badge variant="gold">{topicStats.medium} Medium</Badge>
              <Badge variant="danger">{topicStats.hard} Hard</Badge>
            </div>
            <p className="mt-1 text-xs font-medium text-ink-muted">
              Not sure what to solve next? Let Pick for me choose your highest-leverage problem.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Button
              size="md"
              variant={recommendedPath ? 'primary' : 'outline'}
              leftIcon={<Compass className="h-4 w-4" />}
              onClick={() => setRecommendedPath((v) => !v)}
              className="min-h-[44px] sm:min-h-[38px]"
            >
              Path: {recommendedPath ? 'On' : 'Off'}
            </Button>
            <Button
              size="md"
              variant="gold"
              leftIcon={<Wand2 className="h-4 w-4" />}
              onClick={handlePickForMe}
              className="min-h-[44px] shadow-sm sm:min-h-[38px]"
            >
              Pick for me
            </Button>
          </div>
        </div>

        {pickedItem && (
          <div className="mt-3 rounded-xl border border-brand-gold bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-brand-red-deep">
                <Sparkles className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
                Today&apos;s Pick ({pickedItem.reason})
              </span>
              <button
                type="button"
                onClick={() => setPickedItem(null)}
                aria-label="Dismiss Today's Pick"
                className="inline-flex min-h-[44px] items-center px-3 text-xs font-bold text-ink-muted hover:text-ink sm:min-h-[36px] sm:px-2"
              >
                Dismiss
              </button>
            </div>
            {renderProblemCard(pickedItem.problem, 0)}
          </div>
        )}
      </Card>

      {/* Results Area */}
      {loading || computing ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : !resolvedTopicMeta ? (
        <Card accent="red" className="py-8 text-center">
          <p className="font-display text-base font-extrabold text-ink">
            &ldquo;{activeTopic}&rdquo; is not in our curated dataset yet
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Use the filtered LeetCode links below to practice any problem on LeetCode directly.
          </p>
          <div className="mt-3 flex justify-center">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRequestedNote(true);
                toast.success(`Noted "${activeTopic}" for future dataset expansion!`);
              }}
            >
              {requestedNote ? 'Topic Requested ✓' : 'Request topic'}
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Mobile Sticky Segmented Difficulty Tabs (< lg) */}
          <div
            className="sticky top-[3.35rem] z-20 flex gap-1.5 rounded-2xl border border-poster-border/80 bg-white/95 p-1.5 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#151a26]/95 md:top-[4.25rem] lg:hidden"
            role="tablist"
            aria-label="Filter difficulty"
          >
            {DIFFICULTIES.map((diff) => {
              const active = mobileTab === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTab(diff)}
                  className={`relative min-h-[44px] flex-1 rounded-xl px-2 py-2 text-xs font-extrabold transition-colors ${
                    active
                      ? 'text-brand-red-deep'
                      : 'text-ink-muted hover:bg-poster-pink/50 hover:text-ink'
                  }`}
                >
                  <span>
                    {diff} ({displayBuckets[diff].length})
                  </span>
                  {active && (
                    <motion.span
                      layoutId="practice-diff-underline"
                      transition={reduced ? { duration: 0 } : SPRING_CONFIGS.snappy}
                      className="absolute inset-x-3 bottom-1 h-1 rounded-full bg-brand-red"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* 3 Columns on Desktop, Active Tab on Mobile */}
          <div className="grid gap-4 lg:grid-cols-3">
            {DIFFICULTIES.map((diff) => {
              const list = displayBuckets[diff];
              const limit = visibleLimit[diff];
              const visible = list.slice(0, limit);
              const hiddenOnMobile = mobileTab !== diff ? 'hidden lg:flex' : 'flex';

              return (
                <Card
                  key={diff}
                  accent={diff === 'Easy' ? 'month5' : diff === 'Medium' ? 'month2' : 'month1'}
                  radius="md"
                  className={`${hiddenOnMobile} flex-col gap-3`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-2.5">
                    <div className="flex items-center gap-2">
                      <Badge variant={DIFFICULTY_BADGE[diff]}>
                        <DifficultyIllustration difficulty={diff} size={15} />
                        {diff}
                      </Badge>
                      <span className="text-xs font-bold tabular-nums text-ink-muted">
                        {list.length} problems
                      </span>
                    </div>
                    <Button
                      size="md"
                      variant="ghost"
                      leftIcon={
                        <motion.span
                          animate={reduced ? undefined : { rotate: shuffleSpins[diff] * 360 }}
                          transition={{ duration: 0.35, ease: 'easeOut' }}
                          className="inline-flex"
                        >
                          <Shuffle className="h-4 w-4" />
                        </motion.span>
                      }
                      disabled={list.length <= 1}
                      onClick={() => {
                        setShuffleSpins((prev) => ({ ...prev, [diff]: prev[diff] + 1 }));
                        setShuffledOrder((prev) => ({
                          ...prev,
                          [diff]: shuffleArray(rawBuckets[diff]),
                        }));
                      }}
                      className="min-h-[44px] sm:min-h-[36px]"
                    >
                      Shuffle
                    </Button>
                  </div>

                  {visible.length === 0 ? (
                    <p className="py-6 text-center text-sm text-ink-muted sm:text-xs">
                      No curated {diff} questions for {resolvedTopicMeta.name}. Check LeetCode
                      directly below!
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {visible.map((prob, idx) => renderProblemCard(prob, idx))}
                    </div>
                  )}

                  {list.length > limit && (
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() =>
                        setVisibleLimit((prev) => ({ ...prev, [diff]: prev[diff] + 5 }))
                      }
                      className="min-h-[48px] w-full sm:min-h-[40px]"
                    >
                      Show more ({list.length - limit} remaining)
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* JavaScript Practice & Verified Study Plans */}
      <Card accent="gold" tinted radius="md" padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm font-extrabold text-ink">
                JavaScript Practice &amp; Study Plans
              </h3>
              <Badge variant="yellow">JS · W1–W8</Badge>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Verified official JS practice paths pairing with your Week 1–8 JavaScript tasks.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href="https://leetcode.com/studyplan/30-days-of-javascript/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="gold" rightIcon={<ExternalLink className="h-3 w-3" />}>
                30 Days of JS (LeetCode)
              </Button>
            </a>
            <a href="https://javascript.info/" target="_blank" rel="noopener noreferrer">
              <Button size="sm" variant="outline" rightIcon={<ExternalLink className="h-3 w-3" />}>
                JavaScript.info
              </Button>
            </a>
            <a
              href="https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline" rightIcon={<ExternalLink className="h-3 w-3" />}>
                freeCodeCamp JS
              </Button>
            </a>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/JavaScript"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="ghost" rightIcon={<ExternalLink className="h-3 w-3" />}>
                MDN JS
              </Button>
            </a>
          </div>
        </div>
      </Card>

      {/* Always-Visible LeetCode Filtered Fallback Row */}
      <Card accent="red" radius="md" padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-extrabold text-ink">
              See all {resolvedTopicMeta?.name ?? activeTopic} problems on LeetCode
            </h3>
            <p className="text-[11px] text-ink-muted">
              Direct filtered problemset links on LeetCode.com (always up-to-date)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={getLeetCodeTopicFallbackUrl(fallbackSlug)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline" rightIcon={<ExternalLink className="h-3 w-3" />}>
                All {resolvedTopicMeta?.name ?? activeTopic}
              </Button>
            </a>
            <a
              href={getLeetCodeTopicFallbackUrl(fallbackSlug, 'EASY')}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="ghost" rightIcon={<ExternalLink className="h-3 w-3" />}>
                Easy
              </Button>
            </a>
            <a
              href={getLeetCodeTopicFallbackUrl(fallbackSlug, 'MEDIUM')}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="ghost" rightIcon={<ExternalLink className="h-3 w-3" />}>
                Medium
              </Button>
            </a>
            <a
              href={getLeetCodeTopicFallbackUrl(fallbackSlug, 'HARD')}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="ghost" rightIcon={<ExternalLink className="h-3 w-3" />}>
                Hard
              </Button>
            </a>
          </div>
        </div>
      </Card>

      <DsaFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTracked(null);
          setPrefillData(null);
        }}
        onSave={handleSaveModal}
        initialQuestion={editingTracked}
        prefillQuestion={prefillData}
        existingQuestions={questions}
        defaultWeekId={`w${currentWeekIndex}`}
      />
    </div>
  );
}
