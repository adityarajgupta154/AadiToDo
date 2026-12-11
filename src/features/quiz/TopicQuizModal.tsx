import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { m as motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Flag,
  HelpCircle,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Wand2,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { Badge, Button, FlipCard3D, Mascot, useToast } from '@/components/ui';
import { getTopicsForLanguage, QUIZ_TOPICS_BY_ID } from '@/data/quizBank/catalog';
import { loadQuizQuestionsByIds, preloadAllQuizTopics } from '@/data/quizBank/loader';
import type { QuizDifficultyMode, QuizLanguage, QuizQuestion, QuizTopicMeta } from '@/data/quizBank/types';
import { useAuth } from '@/features/auth/useAuth';
import {
  useAiQuizStorage,
  useAppPreferences,
  useQuizAttempts,
  useQuizStats,
  useQuizUsage,
  useRecordCompletedQuiz,
  useRescheduleQuizRevision,
  useRoadmapMetrics,
} from '@/hooks/useRoadmapData';
import { AiQuizClientError, fetchGeneratedAiQuiz } from '@/lib/aiQuizClient';
import { playSfx, unlockSoundPack } from '@/lib/soundPack';
import { WaterfillLogo, useMotion } from '@/motion';
import { useGamificationFeedbackStore } from '@/store/useGamificationFeedbackStore';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { QuizAttemptDoc } from '@/types';
import {
  buildQuizCacheKey,
  computeQuestionHash,
  normalizeAiTopic,
  stripTopicControlChars,
  type AllowedDsaTopic,
} from '@/utils/aiQuizShared';
import { triggerWeekConfetti, triggerXpGainParticles } from '@/utils/confetti';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateKey } from '@/utils/progress';
import {
  buildPresentedFromQuestionIdsAsync,
  buildTopicStatsUpdate,
  calculateQuizReward,
  findNearbyTopics,
  getDueQuizRevisions,
  getMasteryBadgeMeta,
  getQuizXpEarnedToday,
  nextQuizRevisionSchedule,
  presentQuestionsBatch,
  scoreQuizAnswers,
  searchTopicsFuzzy,
  selectQuizQuestionsAsync,
  tokenizeCodeLine,
  type CodeTokenKind,
  type PresentedQuizQuestion,
  type QuizRewardResult,
} from '@/utils/topicQuiz';

const TopicQuizResultView = lazy(() =>
  import('./TopicQuizResultView').then((m) => ({ default: m.TopicQuizResultView }))
);

type WizardStep = 'language' | 'topic' | 'difficulty' | 'ai-loading' | 'quiz' | 'result' | 'revise-wrong';

const DRAFT_STORAGE_KEY = 'ai-roadmap-topic-quiz-draft-v1';

interface StoredQuizDraft {
  uid: string;
  language: QuizLanguage;
  topicId: string;
  difficultyMode: QuizDifficultyMode;
  questionIds: string[];
  bankQuestions?: QuizQuestion[];
  aiQuestions?: QuizQuestion[];
  quizSource?: 'bank' | 'ai';
  aiCustomTopicLabel?: string;
  aiDsaTopics?: AllowedDsaTopic[];
  currentIndex: number;
  canonicalAnswers: number[];
  checkedFlags: boolean[];
  startedAt: string;
  elapsedSecBeforePause: number;
  isRetryWrongOnly: boolean;
}

const TOKEN_COLORS: Record<CodeTokenKind, string> = {
  keyword: 'text-sky-300 font-semibold',
  string: 'text-amber-300',
  number: 'text-violet-300',
  comment: 'text-slate-400 italic',
  operator: 'text-rose-300',
  plain: 'text-slate-100',
};

function QuizCodeBlock({ code, language }: { code: string; language: QuizLanguage }) {
  const lines = code.split('\n');
  return (
    <div
      className="w-full max-w-full overflow-x-auto rounded-2xl border-2 border-[#1F2430] bg-[#141824] px-3.5 py-3 shadow-inner"
      aria-label="Code snippet"
      data-testid="quiz-code-block"
    >
      <pre className="m-0 font-mono text-xs leading-relaxed sm:text-[13px]">
        <code>
          {lines.map((line, lineIdx) => (
            <div key={lineIdx} className="whitespace-pre">
              {tokenizeCodeLine(line, language).map((tok, tokIdx) => (
                <span key={tokIdx} className={TOKEN_COLORS[tok.kind]}>
                  {tok.text}
                </span>
              ))}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

function loadDraft(uid?: string | null): StoredQuizDraft | null {
  if (!uid || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredQuizDraft;
    if (parsed.uid !== uid || !Array.isArray(parsed.questionIds) || parsed.questionIds.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveDraft(draft: StoredQuizDraft | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!draft) {
      window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }
  } catch {
    // Ignore sessionStorage errors
  }
}

function buildInitialModalState(
  uid: string | null,
  preselect: {
    language?: QuizLanguage;
    topicId?: string;
    startMode?: 'pick' | 'revise-wrong';
  } | null
) {
  if (preselect?.startMode === 'revise-wrong') {
    return {
      step: 'revise-wrong' as WizardStep,
      language: 'java' as QuizLanguage,
      topicId: 'java-loops',
      difficultyMode: 'mixed' as QuizDifficultyMode,
      quizSource: 'bank' as const,
      aiCustomTopicLabel: '',
      aiDsaTopics: [] as AllowedDsaTopic[],
      presented: [] as PresentedQuizQuestion[],
      currentIndex: 0,
      canonicalAnswers: [] as number[],
      checkedFlags: [] as boolean[],
      isRetryWrongOnly: false,
      startedAt: new Date().toISOString(),
      elapsedSecBeforePause: 0,
    };
  }
  if (preselect?.language && preselect?.topicId) {
    return {
      step: 'difficulty' as WizardStep,
      language: preselect.language,
      topicId: preselect.topicId,
      difficultyMode: 'mixed' as QuizDifficultyMode,
      quizSource: 'bank' as const,
      aiCustomTopicLabel: '',
      aiDsaTopics: [] as AllowedDsaTopic[],
      presented: [] as PresentedQuizQuestion[],
      currentIndex: 0,
      canonicalAnswers: [] as number[],
      checkedFlags: [] as boolean[],
      isRetryWrongOnly: false,
      startedAt: new Date().toISOString(),
      elapsedSecBeforePause: 0,
    };
  }
  if (preselect?.language) {
    return {
      step: 'topic' as WizardStep,
      language: preselect.language,
      topicId: getTopicsForLanguage(preselect.language)[0]?.id ?? 'java-loops',
      difficultyMode: 'mixed' as QuizDifficultyMode,
      quizSource: 'bank' as const,
      aiCustomTopicLabel: '',
      aiDsaTopics: [] as AllowedDsaTopic[],
      presented: [] as PresentedQuizQuestion[],
      currentIndex: 0,
      canonicalAnswers: [] as number[],
      checkedFlags: [] as boolean[],
      isRetryWrongOnly: false,
      startedAt: new Date().toISOString(),
      elapsedSecBeforePause: 0,
    };
  }

  const draft = loadDraft(uid);
  if (draft) {
    const ordered =
      draft.aiQuestions && draft.aiQuestions.length > 0
        ? presentQuestionsBatch(draft.aiQuestions.map((q) => ({ ...q, aiGenerated: true })))
        : draft.bankQuestions && draft.bankQuestions.length > 0
          ? presentQuestionsBatch(draft.bankQuestions)
          : [];

    if (ordered.length > 0) {
      return {
        step: 'quiz' as WizardStep,
        language: draft.language,
        topicId: draft.topicId,
        difficultyMode: draft.difficultyMode,
        quizSource: (draft.quizSource ?? (draft.aiQuestions ? 'ai' : 'bank')) as 'bank' | 'ai',
        aiCustomTopicLabel: draft.aiCustomTopicLabel ?? '',
        aiDsaTopics: draft.aiDsaTopics ?? ([] as AllowedDsaTopic[]),
        presented: ordered,
        currentIndex: Math.min(draft.currentIndex, ordered.length - 1),
        canonicalAnswers: draft.canonicalAnswers,
        checkedFlags: draft.checkedFlags,
        isRetryWrongOnly: draft.isRetryWrongOnly,
        startedAt: draft.startedAt,
        elapsedSecBeforePause: draft.elapsedSecBeforePause,
      };
    }
  }

  return {
    step: 'language' as WizardStep,
    language: 'java' as QuizLanguage,
    topicId: 'java-loops',
    difficultyMode: 'mixed' as QuizDifficultyMode,
    quizSource: 'bank' as const,
    aiCustomTopicLabel: '',
    aiDsaTopics: [] as AllowedDsaTopic[],
    presented: [] as PresentedQuizQuestion[],
    currentIndex: 0,
    canonicalAnswers: [] as number[],
    checkedFlags: [] as boolean[],
    isRetryWrongOnly: false,
    startedAt: new Date().toISOString(),
    elapsedSecBeforePause: 0,
  };
}

export function TopicQuizModal() {
  const { user } = useAuth();
  const open = useRoadmapStore((s) => s.quizModalOpen);
  const preselect = useRoadmapStore((s) => s.quizPreselect);
  const closeTopicQuiz = useRoadmapStore((s) => s.closeTopicQuiz);

  if (!open) return null;

  const instanceKey = `${user?.uid ?? 'anon'}-${preselect?.language ?? 'any'}-${preselect?.topicId ?? 'any'}-${preselect?.startMode ?? 'pick'}`;
  return (
    <TopicQuizModalInner
      key={instanceKey}
      uid={user?.uid ?? null}
      preselect={preselect}
      closeTopicQuiz={closeTopicQuiz}
    />
  );
}

function TopicQuizModalInner({
  uid,
  preselect,
  closeTopicQuiz,
}: {
  uid: string | null;
  preselect: {
    language?: QuizLanguage;
    topicId?: string;
    startMode?: 'pick' | 'revise-wrong';
  } | null;
  closeTopicQuiz: () => void;
}) {
  const toast = useToast();
  const pushXpBurst = useGamificationFeedbackStore((s) => s.pushXpBurst);

  const quizAttempts = useQuizAttempts();
  const quizStats = useQuizStats();
  const quizUsage = useQuizUsage();
  const { preferences } = useAppPreferences();
  const { readCache, writeCache, reportQuestion } = useAiQuizStorage();
  const { currentWeekIndex } = useRoadmapMetrics();
  const currentWeekId = `w${currentWeekIndex}`;
  const recordCompletedQuiz = useRecordCompletedQuiz();
  const rescheduleRevision = useRescheduleQuizRevision();

  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  const [initialState] = useState(() => buildInitialModalState(uid, preselect));
  const [step, setStep] = useState<WizardStep>(initialState.step);
  const [language, setLanguage] = useState<QuizLanguage>(initialState.language);
  const [flippedLang, setFlippedLang] = useState<QuizLanguage | null>(null);
  const [topicId, setTopicId] = useState<string>(initialState.topicId);
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyMode, setDifficultyMode] = useState<QuizDifficultyMode>(
    initialState.difficultyMode
  );
  const [quizSource, setQuizSource] = useState<'bank' | 'ai'>(initialState.quizSource);
  const [aiCustomTopicLabel, setAiCustomTopicLabel] = useState(initialState.aiCustomTopicLabel);
  const [aiDsaTopics, setAiDsaTopics] = useState<AllowedDsaTopic[]>(initialState.aiDsaTopics);
  const [freshAiToggle, setFreshAiToggle] = useState(false);
  const [aiError, setAiError] = useState<{
    message: string;
    isOffline: boolean;
    nearestTopic: QuizTopicMeta | null;
  } | null>(null);
  const [reportMenuOpen, setReportMenuOpen] = useState(false);
  const [reportedQMap, setReportedQMap] = useState<Record<string, boolean>>({});
  const aiAbortRef = useRef<AbortController | null>(null);

  const [presented, setPresented] = useState<PresentedQuizQuestion[]>(initialState.presented);
  const [currentIndex, setCurrentIndex] = useState(initialState.currentIndex);
  const [canonicalAnswers, setCanonicalAnswers] = useState<number[]>(initialState.canonicalAnswers);
  const [checkedFlags, setCheckedFlags] = useState<boolean[]>(initialState.checkedFlags);
  const [isRetryWrongOnly, setIsRetryWrongOnly] = useState(initialState.isRetryWrongOnly);
  const [startedAt, setStartedAt] = useState<string>(initialState.startedAt);
  const [elapsedSecBeforePause, setElapsedSecBeforePause] = useState(
    initialState.elapsedSecBeforePause
  );
  const activeSegmentStartMsRef = useRef<number>(0);

  const [lastScore, setLastScore] = useState(0);
  const [lastReward, setLastReward] = useState<QuizRewardResult>({
    rawXp: 0,
    awardedXp: 0,
    cappedByDailyLimit: false,
    remainingDailyCap: 60,
    newDailyQuizXp: 0,
  });
  const [lastWrongIds, setLastWrongIds] = useState<string[]>([]);
  const [answerAnimState, setAnswerAnimState] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [loadingBankQuiz, setLoadingBankQuiz] = useState(false);
  const [sampleRevisionQuestions, setSampleRevisionQuestions] = useState<Record<string, QuizQuestion>>({});
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const dueRevisions = useMemo(() => getDueQuizRevisions(quizStats), [quizStats]);

  // Body scroll lock + focus restore + resume timer start clock
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    activeSegmentStartMsRef.current = Date.now();

    return () => {
      aiAbortRef.current?.abort();
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, []);

  // Persist live draft while mid-quiz
  const syncDraft = useCallback(
    (next: {
      language: QuizLanguage;
      topicId: string;
      difficultyMode: QuizDifficultyMode;
      quizSource: 'bank' | 'ai';
      aiCustomTopicLabel: string;
      aiDsaTopics: AllowedDsaTopic[];
      presented: PresentedQuizQuestion[];
      currentIndex: number;
      canonicalAnswers: number[];
      checkedFlags: boolean[];
      startedAt: string;
      elapsedSecBeforePause: number;
      isRetryWrongOnly: boolean;
    }) => {
      if (!uid) return;
      saveDraft({
        uid,
        language: next.language,
        topicId: next.topicId,
        difficultyMode: next.difficultyMode,
        quizSource: next.quizSource,
        aiCustomTopicLabel: next.aiCustomTopicLabel,
        aiDsaTopics: next.aiDsaTopics,
        bankQuestions: next.quizSource === 'bank' ? next.presented.map((p) => p.question) : undefined,
        aiQuestions: next.quizSource === 'ai' ? next.presented.map((p) => p.question) : undefined,
        questionIds: next.presented.map((p) => p.question.id),
        currentIndex: next.currentIndex,
        canonicalAnswers: next.canonicalAnswers,
        checkedFlags: next.checkedFlags,
        startedAt: next.startedAt,
        elapsedSecBeforePause: next.elapsedSecBeforePause,
        isRetryWrongOnly: next.isRetryWrongOnly,
      });
    },
    [uid]
  );

  const requestClose = useCallback(() => {
    if (step === 'quiz') {
      setConfirmLeaveOpen(true);
      return;
    }
    closeTopicQuiz();
  }, [closeTopicQuiz, step]);

  const pauseAndClose = useCallback(() => {
    const extraSec = Math.round((Date.now() - activeSegmentStartMsRef.current) / 1000);
    syncDraft({
      language,
      topicId,
      difficultyMode,
      quizSource,
      aiCustomTopicLabel,
      aiDsaTopics,
      presented,
      currentIndex,
      canonicalAnswers,
      checkedFlags,
      startedAt,
      elapsedSecBeforePause: elapsedSecBeforePause + Math.max(0, extraSec),
      isRetryWrongOnly,
    });
    setConfirmLeaveOpen(false);
    closeTopicQuiz();
    toast.info('Quiz paused — open Topic Quiz anytime to resume!');
  }, [
    aiCustomTopicLabel,
    aiDsaTopics,
    canonicalAnswers,
    checkedFlags,
    closeTopicQuiz,
    currentIndex,
    difficultyMode,
    elapsedSecBeforePause,
    isRetryWrongOnly,
    language,
    presented,
    quizSource,
    startedAt,
    syncDraft,
    toast,
    topicId,
  ]);

  const discardAndClose = useCallback(() => {
    saveDraft(null);
    setConfirmLeaveOpen(false);
    closeTopicQuiz();
  }, [closeTopicQuiz]);

  // Global Escape handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmLeaveOpen) {
          setConfirmLeaveOpen(false);
        } else {
          requestClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLeaveOpen, requestClose]);

  // Warm built-in offline topic bank chunks once modal opens while online
  useEffect(() => {
    void preloadAllQuizTopics();
  }, []);

  // Legacy draft fallback: if draft was saved before bankQuestions inline snapshot existed, hydrate via lazy ID lookup
  useEffect(() => {
    if (presented.length > 0 || preselect?.startMode || preselect?.language) return;
    const draft = loadDraft(uid);
    if (!draft || draft.aiQuestions?.length || draft.bankQuestions?.length || draft.questionIds.length === 0) return;
    let cancelled = false;
    void buildPresentedFromQuestionIdsAsync(draft.questionIds).then((loaded) => {
      if (cancelled || loaded.length === 0) return;
      setLanguage(draft.language);
      setTopicId(draft.topicId);
      setDifficultyMode(draft.difficultyMode);
      setQuizSource('bank');
      setPresented(loaded);
      setCurrentIndex(Math.min(draft.currentIndex, loaded.length - 1));
      setCanonicalAnswers(draft.canonicalAnswers);
      setCheckedFlags(draft.checkedFlags);
      setIsRetryWrongOnly(draft.isRetryWrongOnly);
      setStartedAt(draft.startedAt);
      setElapsedSecBeforePause(draft.elapsedSecBeforePause);
      setStep('quiz');
    });
    return () => {
      cancelled = true;
    };
  }, [preselect, presented.length, uid]);

  // Lazy load sample prompts only when viewing the revise-wrong deck
  useEffect(() => {
    if (step !== 'revise-wrong' || dueRevisions.length === 0) return;
    const firstWrongIds = dueRevisions
      .map((s) => s.wrongQuestionIds[0])
      .filter((id): id is string => Boolean(id));
    if (firstWrongIds.length === 0) return;
    let cancelled = false;
    void loadQuizQuestionsByIds(firstWrongIds).then((qs) => {
      if (cancelled) return;
      const next: Record<string, QuizQuestion> = {};
      for (const q of qs) next[q.id] = q;
      setSampleRevisionQuestions(next);
    });
    return () => {
      cancelled = true;
    };
  }, [dueRevisions, step]);

  const startQuiz = useCallback(
    async (opts?: {
      targetTopicId?: string;
      targetLanguage?: QuizLanguage;
      targetDifficulty?: QuizDifficultyMode;
      retryIds?: string[];
    }) => {
      unlockSoundPack();
      playSfx('pour');
      triggerHaptic('tap');

      const lang = opts?.targetLanguage ?? language;
      const tId = opts?.targetTopicId ?? topicId;
      const diff = opts?.targetDifficulty ?? difficultyMode;
      const recentIds = quizStats[tId]?.recentQuestionIds ?? [];

      setLoadingBankQuiz(true);
      let picked: PresentedQuizQuestion[];
      try {
        picked = opts?.retryIds
          ? await buildPresentedFromQuestionIdsAsync(opts.retryIds)
          : await selectQuizQuestionsAsync({
              topicId: tId,
              difficulty: diff,
              recentQuestionIds: recentIds,
              count: 5,
            });
      } catch {
        toast.info('Is topic ka offline bank load nahi ho paaya — internet on karke dubara try karo!');
        return;
      } finally {
        setLoadingBankQuiz(false);
      }

      if (picked.length === 0) {
        toast.info('Is topic mein abhi questions nahi hain — ek aur topic chuno!');
        return;
      }

      const initAnswers = picked.map(() => -1);
      const initChecked = picked.map(() => false);
      const nowIso = new Date().toISOString();

      setLanguage(lang);
      setTopicId(tId);
      setDifficultyMode(diff);
      setQuizSource('bank');
      setAiCustomTopicLabel('');
      setAiDsaTopics([]);
      setAiError(null);
      setReportMenuOpen(false);
      setPresented(picked);
      setCurrentIndex(0);
      setCanonicalAnswers(initAnswers);
      setCheckedFlags(initChecked);
      setIsRetryWrongOnly(Boolean(opts?.retryIds));
      setStartedAt(nowIso);
      setElapsedSecBeforePause(0);
      activeSegmentStartMsRef.current = Date.now();
      setAnswerAnimState('idle');
      setStep('quiz');

      syncDraft({
        language: lang,
        topicId: tId,
        difficultyMode: diff,
        quizSource: 'bank',
        aiCustomTopicLabel: '',
        aiDsaTopics: [],
        presented: picked,
        currentIndex: 0,
        canonicalAnswers: initAnswers,
        checkedFlags: initChecked,
        startedAt: nowIso,
        elapsedSecBeforePause: 0,
        isRetryWrongOnly: Boolean(opts?.retryIds),
      });
    },
    [difficultyMode, language, quizStats, syncDraft, toast, topicId]
  );

  const startRetryInlineQuestions = useCallback(
    (wrongQs: QuizQuestion[]) => {
      if (wrongQs.length === 0) return;
      unlockSoundPack();
      playSfx('pour');
      const presentedWrong = presentQuestionsBatch(wrongQs);
      const initAnswers = presentedWrong.map(() => -1);
      const initChecked = presentedWrong.map(() => false);
      const nowIso = new Date().toISOString();
      setPresented(presentedWrong);
      setCurrentIndex(0);
      setCanonicalAnswers(initAnswers);
      setCheckedFlags(initChecked);
      setIsRetryWrongOnly(true);
      setReportMenuOpen(false);
      setStartedAt(nowIso);
      setElapsedSecBeforePause(0);
      activeSegmentStartMsRef.current = Date.now();
      setAnswerAnimState('idle');
      setStep('quiz');
    },
    []
  );

  const launchAiQuiz = useCallback(
    async (opts: {
      topicLabel: string;
      statsTopicId: string;
      lang: QuizLanguage;
      diff: QuizDifficultyMode;
      forceFresh: boolean;
    }) => {
      unlockSoundPack();
      playSfx('pour');
      triggerHaptic('tap');

      const cleanTopic = stripTopicControlChars(opts.topicLabel).slice(0, 60);
      const cacheKey = buildQuizCacheKey(opts.lang, cleanTopic, opts.diff);
      const nearestTopic = findNearbyTopics(opts.lang, cleanTopic, 1)[0] ?? null;

      setAiError(null);
      setReportMenuOpen(false);
      setLanguage(opts.lang);
      setTopicId(opts.statsTopicId);
      setAiCustomTopicLabel(cleanTopic);
      setDifficultyMode(opts.diff);
      setStep('ai-loading');

      aiAbortRef.current?.abort();
      const controller = new AbortController();
      aiAbortRef.current = controller;

      try {
        let questionsToRun: QuizQuestion[] | null = null;
        let resolvedDsaTopics: AllowedDsaTopic[] = [];
        let fromCache = false;

        if (!opts.forceFresh) {
          const cached = await readCache(cacheKey);
          if (cached && cached.questions.length > 0) {
            questionsToRun = cached.questions;
            resolvedDsaTopics = cached.dsaTopics;
            fromCache = true;
          }
        }

        if (!questionsToRun) {
          const recentHashes = Array.from(
            new Set([
              ...(quizStats[opts.statsTopicId]?.recentQuestionIds ?? []),
            ])
          ).slice(0, 30);

          const res = await fetchGeneratedAiQuiz({
            language: opts.lang,
            topic: cleanTopic,
            difficulty: opts.diff,
            avoidHashes: recentHashes,
            explanationStyle: preferences.quizExplanationStyle ?? 'hinglish',
            signal: controller.signal,
          });

          questionsToRun = res.questions;
          resolvedDsaTopics = res.dsaTopics;

          const nowMs = Date.now();
          const nowIso = new Date(nowMs).toISOString();
          const expiresIso = new Date(nowMs + 14 * 24 * 60 * 60 * 1000).toISOString();
          void writeCache({
            cacheKey,
            language: opts.lang,
            topic: cleanTopic,
            normalizedTopic: normalizeAiTopic(cleanTopic),
            difficulty: opts.diff,
            questions: res.questions,
            dsaTopics: res.dsaTopics,
            modelUsed: res.modelUsed,
            createdAt: nowIso,
            expiresAt: expiresIso,
          });
        }

        const presentedAi = presentQuestionsBatch(questionsToRun);
        const initAnswers = presentedAi.map(() => -1);
        const initChecked = presentedAi.map(() => false);
        const nowIso = new Date().toISOString();

        setQuizSource('ai');
        setAiDsaTopics(resolvedDsaTopics);
        setPresented(presentedAi);
        setCurrentIndex(0);
        setCanonicalAnswers(initAnswers);
        setCheckedFlags(initChecked);
        setIsRetryWrongOnly(false);
        setStartedAt(nowIso);
        setElapsedSecBeforePause(0);
        activeSegmentStartMsRef.current = Date.now();
        setAnswerAnimState('idle');
        setStep('quiz');

        if (fromCache) {
          toast.info('Loaded saved AI quiz from your 14-day cache!');
        }

        syncDraft({
          language: opts.lang,
          topicId: opts.statsTopicId,
          difficultyMode: opts.diff,
          quizSource: 'ai',
          aiCustomTopicLabel: cleanTopic,
          aiDsaTopics: resolvedDsaTopics,
          presented: presentedAi,
          currentIndex: 0,
          canonicalAnswers: initAnswers,
          checkedFlags: initChecked,
          startedAt: nowIso,
          elapsedSecBeforePause: 0,
          isRetryWrongOnly: false,
        });
      } catch (err) {
        if (controller.signal.aborted && err instanceof AiQuizClientError && err.message === 'Request cancelled.') {
          setStep('topic');
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : 'AI abhi busy hai — nearby bank topic try karo!';
        const isOffline =
          (err instanceof AiQuizClientError && err.code === 'OFFLINE') ||
          (typeof navigator !== 'undefined' && navigator.onLine === false);
        setAiError({ message, isOffline, nearestTopic });
        setStep('topic');
      }
    },
    [preferences.quizExplanationStyle, quizStats, readCache, syncDraft, toast, writeCache]
  );

  const finishQuiz = useCallback(
    async (finalCanonicalAnswers: number[]) => {
      saveDraft(null);
      const questions = presented.map((p) => p.question);
      const { score, wrongQuestionIds, correctQuestionIds } = scoreQuizAnswers(
        questions,
        finalCanonicalAnswers
      );
      const todayXp = getQuizXpEarnedToday(quizAttempts, new Date(), quizSource);
      const reward = calculateQuizReward({
        correctCount: score,
        totalCount: questions.length,
        existingDailyQuizXp: todayXp,
        countedForXp: !isRetryWrongOnly,
        isAiQuiz: quizSource === 'ai',
      });

      const elapsedNowSec = Math.round((Date.now() - activeSegmentStartMsRef.current) / 1000);
      const durationSec = Math.max(10, elapsedSecBeforePause + Math.max(0, elapsedNowSec));
      const finishedAt = new Date().toISOString();
      const topicName = aiCustomTopicLabel || QUIZ_TOPICS_BY_ID.get(topicId)?.name || topicId;
      const statsTopicKey =
        topicId ||
        `ai-${language}-${normalizeAiTopic(topicName).replace(/[^a-z0-9]+/g, '-') || 'custom'}`.slice(
          0,
          60
        );

      setLastScore(score);
      setLastReward(reward);
      setLastWrongIds(wrongQuestionIds);
      setStep('result');

      if (!isRetryWrongOnly && score === 5 && questions.length === 5) {
        playSfx('levelUp');
        triggerHaptic('milestone');
        triggerWeekConfetti();
      } else if (score >= 3) {
        playSfx('tick');
        triggerHaptic('complete');
        if (reward.awardedXp > 0) triggerXpGainParticles();
      }

      if (reward.awardedXp > 0) {
        pushXpBurst(reward.awardedXp, `${topicName} Quiz`);
      }

      const attemptPayload: Omit<QuizAttemptDoc, 'id'> = {
        language,
        topicId: statsTopicKey,
        topicName,
        difficulty: difficultyMode,
        startedAt,
        finishedAt,
        score,
        total: questions.length,
        questionIds: questions.map((q) => q.id),
        answers: finalCanonicalAnswers,
        xpEarned: reward.awardedXp,
        durationSec,
        weekId: currentWeekId,
        source: quizSource,
      };

      const nextStats = buildTopicStatsUpdate({
        prev: quizStats[statsTopicKey],
        attempt: { id: 'pending', ...attemptPayload },
        wrongQuestionIdsInAttempt: wrongQuestionIds,
        correctQuestionIdsInAttempt: correctQuestionIds,
        isRetryWrongOnly,
      });

      setSavingResult(true);
      await recordCompletedQuiz({
        attempt: attemptPayload,
        nextTopicStats: nextStats,
      });
      setSavingResult(false);
    },
    [
      aiCustomTopicLabel,
      currentWeekId,
      difficultyMode,
      elapsedSecBeforePause,
      isRetryWrongOnly,
      language,
      presented,
      pushXpBurst,
      quizAttempts,
      quizSource,
      quizStats,
      recordCompletedQuiz,
      startedAt,
      topicId,
    ]
  );

  const currentItem = presented[currentIndex] ?? null;
  const currentChecked = checkedFlags[currentIndex] ?? false;
  const currentChosenCanonical = canonicalAnswers[currentIndex] ?? -1;

  const selectOption = useCallback(
    (displayedIdx: number) => {
      if (!currentItem || currentChecked) return;
      unlockSoundPack();
      const chosenCanonical = currentItem.originalIndices[displayedIdx] ?? 0;
      const isCorrect = chosenCanonical === currentItem.question.correctIndex;

      const nextAnswers = [...canonicalAnswers];
      nextAnswers[currentIndex] = chosenCanonical;
      const nextChecked = [...checkedFlags];
      nextChecked[currentIndex] = true;

      setCanonicalAnswers(nextAnswers);
      setCheckedFlags(nextChecked);
      setAnswerAnimState(isCorrect ? 'correct' : 'wrong');

      if (isCorrect) {
        playSfx('tick');
        triggerHaptic('complete');
      } else {
        playSfx('error');
        triggerHaptic('tap');
      }

      syncDraft({
        language,
        topicId,
        difficultyMode,
        quizSource,
        aiCustomTopicLabel,
        aiDsaTopics,
        presented,
        currentIndex,
        canonicalAnswers: nextAnswers,
        checkedFlags: nextChecked,
        startedAt,
        elapsedSecBeforePause,
        isRetryWrongOnly,
      });
    },
    [
      aiCustomTopicLabel,
      aiDsaTopics,
      canonicalAnswers,
      checkedFlags,
      currentChecked,
      currentIndex,
      currentItem,
      difficultyMode,
      elapsedSecBeforePause,
      isRetryWrongOnly,
      language,
      presented,
      quizSource,
      startedAt,
      syncDraft,
      topicId,
    ]
  );

  const handleSkipQuestion = useCallback(() => {
    if (!currentItem || currentChecked) return;
    unlockSoundPack();
    playSfx('error');
    const nextAnswers = [...canonicalAnswers];
    nextAnswers[currentIndex] = -1;
    const nextChecked = [...checkedFlags];
    nextChecked[currentIndex] = true;
    setCanonicalAnswers(nextAnswers);
    setCheckedFlags(nextChecked);
    setAnswerAnimState('wrong');
    syncDraft({
      language,
      topicId,
      difficultyMode,
      quizSource,
      aiCustomTopicLabel,
      aiDsaTopics,
      presented,
      currentIndex,
      canonicalAnswers: nextAnswers,
      checkedFlags: nextChecked,
      startedAt,
      elapsedSecBeforePause,
      isRetryWrongOnly,
    });
  }, [
    aiCustomTopicLabel,
    aiDsaTopics,
    canonicalAnswers,
    checkedFlags,
    currentChecked,
    currentIndex,
    currentItem,
    difficultyMode,
    elapsedSecBeforePause,
    isRetryWrongOnly,
    language,
    presented,
    quizSource,
    startedAt,
    syncDraft,
    topicId,
  ]);

  const handleAdvanceQuestion = useCallback(() => {
    if (!currentChecked) return;
    if (currentIndex + 1 < presented.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      setAnswerAnimState('idle');
      syncDraft({
        language,
        topicId,
        difficultyMode,
        quizSource,
        aiCustomTopicLabel,
        aiDsaTopics,
        presented,
        currentIndex: nextIdx,
        canonicalAnswers,
        checkedFlags,
        startedAt,
        elapsedSecBeforePause,
        isRetryWrongOnly,
      });
    } else {
      void finishQuiz(canonicalAnswers);
    }
  }, [
    aiCustomTopicLabel,
    aiDsaTopics,
    canonicalAnswers,
    checkedFlags,
    currentChecked,
    currentIndex,
    difficultyMode,
    elapsedSecBeforePause,
    finishQuiz,
    isRetryWrongOnly,
    language,
    presented,
    quizSource,
    startedAt,
    syncDraft,
    topicId,
  ]);

  // Keyboard shortcuts: 1-4 choose option, Enter advances
  useEffect(() => {
    if (step !== 'quiz' || confirmLeaveOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (!currentChecked && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        selectOption(Number(e.key) - 1);
      } else if (currentChecked && e.key === 'Enter') {
        e.preventDefault();
        handleAdvanceQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmLeaveOpen, currentChecked, handleAdvanceQuestion, selectOption, step]);

  // Topic listing & fuzzy search state
  const topicMatches = useMemo(
    () => searchTopicsFuzzy(language, searchQuery),
    [language, searchQuery]
  );

  const groupedTopics = useMemo(() => {
    const groups = new Map<string, QuizTopicMeta[]>();
    for (const m of topicMatches) {
      const list = groups.get(m.topic.category) ?? [];
      list.push(m.topic);
      groups.set(m.topic.category, list);
    }
    return Array.from(groups.entries());
  }, [topicMatches]);

  const showCustomFallback = useMemo(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return false;
    if (topicMatches.length === 0) return true;
    return topicMatches[0].score < 88;
  }, [searchQuery, topicMatches]);

  const nearbyTopics = useMemo(
    () => (showCustomFallback ? findNearbyTopics(language, searchQuery, 4) : []),
    [language, searchQuery, showCustomFallback]
  );

  const recentLanguageTopics = useMemo(() => {
    const seen = new Set<string>();
    const list: QuizTopicMeta[] = [];
    for (const a of quizAttempts) {
      if (a.language !== language || seen.has(a.topicId)) continue;
      const meta = QUIZ_TOPICS_BY_ID.get(a.topicId);
      if (meta) {
        seen.add(a.topicId);
        list.push(meta);
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [language, quizAttempts]);

  const activeTopicMeta = QUIZ_TOPICS_BY_ID.get(topicId);
  const answeredCount = checkedFlags.filter(Boolean).length;
  const currentIsCorrect =
    Boolean(currentItem) && currentChosenCanonical === currentItem!.question.correctIndex;

  const quizMascotMood = !currentChecked
    ? 'focused'
    : currentIsCorrect
      ? 'cheering'
      : 'worried';

  const quizMascotSpeech = !currentChecked
    ? 'Dhyan se padho, 1-4 press ya tap karo!'
    : currentIsCorrect
      ? 'Sahi jawab! +5 XP'
      : 'Galat, par koi baat nahi, explanation dekho.';

  const stepOrder: Array<{ id: WizardStep; label: string }> = [
    { id: 'language', label: 'Language' },
    { id: 'topic', label: 'Topic' },
    { id: 'difficulty', label: 'Difficulty' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'result', label: 'Result' },
  ];

  const handleChooseLanguage = (lang: QuizLanguage) => {
    unlockSoundPack();
    playSfx('pop');
    triggerHaptic('tap');
    setFlippedLang(lang);
    setLanguage(lang);
    const firstTopic = getTopicsForLanguage(lang)[0];
    if (firstTopic) setTopicId(firstTopic.id);
    window.setTimeout(() => {
      setFlippedLang(null);
      setStep('topic');
    }, isOff ? 0 : 180);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-quiz-title"
      data-testid="topic-quiz-modal"
    >
      <div
        onClick={requestClose}
        className="fixed inset-0 bg-ink/55 backdrop-blur-[2px]"
      />

      <div
        style={{ maxHeight: '100dvh' }}
        className="toy-card-sticker relative z-10 flex h-[100dvh] w-full max-w-3xl flex-col overflow-hidden bg-white pb-[env(safe-area-inset-bottom)] dark:bg-[#151a26] md:h-auto md:max-h-[90dvh] md:rounded-poster"
      >
        {/* Header with Step Progress */}
        <header className="shrink-0 border-b-2 border-[#1F2430]/15 bg-ribbon-red px-4 py-3 text-white sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {step !== 'language' && step !== 'quiz' && step !== 'result' && (
                <button
                  type="button"
                  onClick={() => {
                    if (step === 'ai-loading') {
                      aiAbortRef.current?.abort();
                      setStep('topic');
                    } else if (step === 'topic' || step === 'revise-wrong') {
                      setStep('language');
                    } else if (step === 'difficulty') {
                      setStep('topic');
                    }
                  }}
                  aria-label="Go back"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <div className="min-w-0">
                <h2
                  id="topic-quiz-title"
                  className="truncate font-display text-base font-black sm:text-lg"
                >
                  Topic Quiz{' '}
                  {(aiCustomTopicLabel || activeTopicMeta?.name) && step !== 'language'
                    ? `· ${aiCustomTopicLabel || activeTopicMeta?.name}`
                    : ''}
                </h2>
                <p className="text-[11px] font-semibold text-white/85">
                  Chalo shuru karte hain! · 5 Questions · Learn by doing
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={requestClose}
              aria-label="Close Topic Quiz"
              data-testid="close-topic-quiz-btn"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {step !== 'revise-wrong' && (
            <nav aria-label="Quiz progress steps" className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {stepOrder.map((s, idx) => {
                const effectiveStep = step === 'ai-loading' ? 'difficulty' : step;
                const activeIdx = stepOrder.findIndex((o) => o.id === effectiveStep);
                const done = idx < activeIdx;
                const current = s.id === effectiveStep;
                return (
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      current
                        ? 'bg-month-2 text-ink shadow-[0_2px_0_#1F2430]'
                        : done
                          ? 'bg-white/25 text-white'
                          : 'bg-black/15 text-white/70'
                    }`}
                  >
                    <span>{idx + 1}.</span>
                    <span>{s.label}</span>
                  </span>
                );
              })}
            </nav>
          )}
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">
          {/* Leave Mid-Quiz Confirmation */}
          {confirmLeaveOpen && (
            <div
              data-testid="quiz-leave-confirm"
              className="mb-4 rounded-2xl border-2 border-[#1F2430] bg-month-2-tint p-4 shadow-[0_3px_0_#1F2430] dark:border-amber-300 dark:bg-[#1B2440]"
            >
              <p className="font-display text-sm font-black text-ink">
                Quiz abhi chal raha hai! Kya karna hai?
              </p>
              <p className="mt-1 text-xs font-medium text-ink-muted">
                Pause karoge toh baad mein yahin se resume kar sakte ho.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setConfirmLeaveOpen(false)}
                  data-testid="quiz-stay-btn"
                >
                  Resume quiz
                </Button>
                <Button
                  variant="gold"
                  size="sm"
                  onClick={pauseAndClose}
                  data-testid="quiz-pause-btn"
                >
                  Pause &amp; close
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={discardAndClose}
                  data-testid="quiz-discard-btn"
                >
                  Discard &amp; leave
                </Button>
              </div>
            </div>
          )}

          {/* STEP 1: LANGUAGE CHOICE */}
          {step === 'language' && (
            <div className="space-y-5" data-testid="quiz-step-language">
              <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#1F2430]/15 bg-poster-pink/45 p-3.5 dark:border-navy-border dark:bg-navy-elevated">
                <div>
                  <h3 className="font-display text-base font-black text-ink sm:text-lg">
                    Pehle language chuno
                  </h3>
                  <p className="text-xs font-medium text-ink-muted">
                    Tap either card to unlock its curated topic bank &amp; code challenges.
                  </p>
                </div>
                <Mascot mood="cheering" size="sm" animate={!isOff} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(['java', 'javascript'] as const).map((lang) => {
                  const topicsCount = getTopicsForLanguage(lang).length;
                  const isJava = lang === 'java';
                  return (
                    <FlipCard3D
                      key={lang}
                      flipped={flippedLang === lang}
                      front={
                        <button
                          type="button"
                          onClick={() => handleChooseLanguage(lang)}
                          data-testid={`quiz-lang-${lang}`}
                          className={`group flex min-h-[150px] w-full flex-col justify-between rounded-2xl border-2 border-[#1F2430] p-5 text-left transition hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red dark:border-navy-border ${
                            isJava
                              ? 'bg-gradient-to-br from-rose-50 via-white to-amber-50 shadow-[0_5px_0_#1F2430] dark:from-[#261826] dark:via-[#1B2440] dark:to-[#1F2544]'
                              : 'bg-gradient-to-br from-amber-50 via-white to-sky-50 shadow-[0_5px_0_#1F2430] dark:from-[#262317] dark:via-[#1B2440] dark:to-[#192842]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#1F2430] font-display text-xl font-black shadow-[0_3px_0_#1F2430] ${
                                isJava
                                  ? 'bg-ribbon-red text-white'
                                  : 'bg-month-2 text-ink'
                              }`}
                            >
                              {isJava ? 'Jv' : 'JS'}
                            </span>
                            <Badge variant={isJava ? 'red' : 'gold'}>
                              {topicsCount} Topics
                            </Badge>
                          </div>

                          <div className="mt-4">
                            <div className="font-display text-xl font-black text-ink">
                              {isJava ? 'Java' : 'JavaScript'}
                            </div>
                            <p className="mt-0.5 text-xs font-medium text-ink-muted">
                              {isJava
                                ? 'Loops, OOP, Arrays, Strings, Collections & DSA prep'
                                : 'ES6, Equality, Array Methods, Closures, Promises & DOM'}
                            </p>
                          </div>
                        </button>
                      }
                      back={
                        <div className="flex min-h-[150px] items-center justify-center rounded-2xl border-2 border-[#1F2430] bg-month-2 p-5 font-display text-lg font-black text-ink shadow-[0_5px_0_#1F2430]">
                          Chalo {isJava ? 'Java' : 'JavaScript'} start karte hain!
                        </div>
                      }
                    />
                  );
                })}
              </div>

              {dueRevisions.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50/75 p-4 dark:border-rose-500/40 dark:bg-rose-950/25">
                  <div>
                    <div className="font-display text-sm font-black text-ink">
                      Revise wrong questions ({dueRevisions.reduce((s, x) => s + x.wrongQuestionIds.length, 0)})
                    </div>
                    <p className="text-xs text-ink-muted">
                      Spaced repetition deck (1d → 3d → 7d → 14d) for previously missed MCQs.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStep('revise-wrong')}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Open Revision Deck
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: TOPIC PICKER + FUZZY SEARCH + AI GENERATOR */}
          {step === 'topic' && (
            <div className="space-y-4" data-testid="quiz-step-topic">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (aiError) setAiError(null);
                  }}
                  placeholder={`Search ${language === 'java' ? 'Java' : 'JavaScript'} topic or type any custom topic...`}
                  aria-label="Search quiz topics"
                  data-testid="quiz-topic-search-input"
                  className="min-h-[44px] w-full rounded-2xl border-2 border-[#1F2430] bg-white pl-10 pr-4 text-base text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand-red dark:border-navy-border dark:bg-navy-card sm:text-sm"
                />
              </div>

              {/* Fresh AI Questions Toggle + Daily Quota Pill */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1F2430]/20 bg-poster-pink/35 px-3.5 py-2.5 dark:border-navy-border dark:bg-navy-elevated">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                    <Wand2 className="h-3.5 w-3.5 shrink-0 text-brand-red" aria-hidden="true" />
                    <span>Fresh AI questions</span>
                    {quizUsage &&
                      quizUsage.dateKey === new Date().toISOString().slice(0, 10) && (
                        <Badge variant="info" data-testid="quiz-ai-quota-badge">
                          {quizUsage.dailyCount}/{quizUsage.dailyLimit} today
                        </Badge>
                      )}
                  </div>
                  <p className="text-[11px] font-medium text-ink-muted">
                    Bank topics par naye live AI questions generate karo (internet needed).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={freshAiToggle}
                  aria-label="Toggle Fresh AI questions"
                  data-testid="quiz-fresh-ai-toggle"
                  onClick={() => {
                    playSfx('pop');
                    setFreshAiToggle((prev) => !prev);
                  }}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-xs font-extrabold transition ${
                    freshAiToggle
                      ? 'border-[#1F2430] bg-brand-red text-white shadow-[0_2px_0_#1F2430]'
                      : 'border-[#1F2430]/40 bg-white text-ink dark:border-navy-border dark:bg-navy-card'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{freshAiToggle ? 'Fresh AI: ON' : 'Fresh AI: OFF'}</span>
                </button>
              </div>

              {/* AI Error Banner with Automatic Nearest Bank Topic Fallback */}
              {aiError && (
                <div
                  role="alert"
                  data-testid="quiz-ai-error-banner"
                  className="rounded-2xl border-2 border-rose-500 bg-rose-50/90 p-4 dark:border-rose-400/60 dark:bg-rose-950/35"
                >
                  <div className="flex items-start gap-2.5">
                    {aiError.isOffline ? (
                      <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-300" />
                    ) : (
                      <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-300" />
                    )}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div>
                        <p className="font-display text-sm font-black text-rose-950 dark:text-rose-100">
                          {aiError.message}
                        </p>
                        {aiError.nearestTopic && (
                          <p className="mt-0.5 text-xs font-medium text-rose-900/80 dark:text-rose-200/85">
                            Offline bank topic instant fallback available: {aiError.nearestTopic.name}
                          </p>
                        )}
                      </div>
                      {aiError.nearestTopic && (
                        <Button
                          variant="primary"
                          size="sm"
                          data-testid="quiz-ai-fallback-bank-btn"
                          onClick={() => {
                            const fallback = aiError.nearestTopic!;
                            setAiError(null);
                            setQuizSource('bank');
                            setAiCustomTopicLabel('');
                            setTopicId(fallback.id);
                            setStep('difficulty');
                          }}
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          Switch to {aiError.nearestTopic.name} (Offline Bank)
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {recentLanguageTopics.length > 0 && !searchQuery.trim() && (
                <div>
                  <div className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
                    Recent topics
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentLanguageTopics.map((meta) => {
                      const stat = quizStats[meta.id];
                      const badge = stat ? getMasteryBadgeMeta(stat.bestScore) : null;
                      return (
                        <button
                          key={meta.id}
                          type="button"
                          onClick={() => {
                            playSfx('pop');
                            setAiError(null);
                            setTopicId(meta.id);
                            if (freshAiToggle) {
                              setQuizSource('ai');
                              setAiCustomTopicLabel(meta.name);
                            } else {
                              setQuizSource('bank');
                              setAiCustomTopicLabel('');
                            }
                            setStep('difficulty');
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-[#1F2430]/60 bg-poster-pink/55 px-3 py-1 text-xs font-extrabold text-ink hover:bg-month-2-tint dark:border-navy-border dark:bg-navy-elevated"
                        >
                          <span>{meta.name}</span>
                          {badge && <Badge variant={badge.variant}>{stat.bestScore}/5</Badge>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {showCustomFallback && (
                <div
                  data-testid="quiz-custom-topic-fallback"
                  className="rounded-2xl border-2 border-[#1F2430] bg-month-2-tint/85 p-4 shadow-[0_3px_0_#1F2430] dark:border-amber-400/60 dark:bg-amber-950/30"
                >
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand-red dark:text-amber-300" />
                    <div className="min-w-0 flex-1 space-y-3">
                      <div>
                        <h4 className="font-display text-sm font-black text-ink">
                          Custom topic: &ldquo;{searchQuery.trim()}&rdquo;
                        </h4>
                        <p className="mt-0.5 text-xs font-medium text-ink-muted">
                          Needs internet · AI questions can rarely contain mistakes.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          data-testid="quiz-generate-ai-btn"
                          leftIcon={<Wand2 className="h-3.5 w-3.5" />}
                          onClick={() => {
                            const typed = stripTopicControlChars(searchQuery.trim()).slice(0, 60);
                            if (typed.length < 2) return;
                            const slug =
                              normalizeAiTopic(typed).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
                              'custom';
                            const statsTopicId = `ai-${language}-${slug}`.slice(0, 60);
                            void launchAiQuiz({
                              topicLabel: typed,
                              statsTopicId,
                              lang: language,
                              diff: difficultyMode,
                              forceFresh: freshAiToggle,
                            });
                          }}
                        >
                          Generate with AI
                        </Button>
                      </div>

                      {nearbyTopics.length > 0 && (
                        <div>
                          <div className="mb-1.5 text-[11px] font-bold text-ink-muted">
                            Or try nearby offline bank topics:
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {nearbyTopics.map((topic) => (
                              <button
                                key={topic.id}
                                type="button"
                                onClick={() => {
                                  playSfx('pop');
                                  setAiError(null);
                                  setTopicId(topic.id);
                                  if (freshAiToggle) {
                                    setQuizSource('ai');
                                    setAiCustomTopicLabel(topic.name);
                                  } else {
                                    setQuizSource('bank');
                                    setAiCustomTopicLabel('');
                                  }
                                  setStep('difficulty');
                                }}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border-2 border-[#1F2430] bg-white px-3 py-1 text-xs font-extrabold text-ink hover:bg-poster-pink/40 dark:border-navy-border dark:bg-navy-card"
                              >
                                {topic.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Grouped Topic List */}
              <div className="space-y-4">
                {groupedTopics.map(([category, items]) => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                      {category}
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {items.map((topic) => {
                        const stat = quizStats[topic.id];
                        const badgeMeta = stat ? getMasteryBadgeMeta(stat.bestScore) : null;
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            data-testid={`quiz-topic-${topic.id}`}
                            onClick={() => {
                              playSfx('pop');
                              triggerHaptic('tap');
                              setAiError(null);
                              setTopicId(topic.id);
                              if (freshAiToggle) {
                                setQuizSource('ai');
                                setAiCustomTopicLabel(topic.name);
                              } else {
                                setQuizSource('bank');
                                setAiCustomTopicLabel('');
                              }
                              setStep('difficulty');
                            }}
                            className="flex min-h-[60px] items-center justify-between gap-2 rounded-2xl border-2 border-[#1F2430]/80 bg-white px-3.5 py-2.5 text-left shadow-[0_2px_0_rgba(31,36,48,0.14)] transition hover:-translate-y-0.5 hover:bg-poster-pink/40 dark:border-navy-border dark:bg-navy-card dark:hover:bg-navy-elevated"
                          >
                            <div className="min-w-0">
                              <div className="font-display text-sm font-extrabold text-ink">
                                {topic.name}
                              </div>
                              <div className="mt-0.5 text-[11px] font-semibold text-ink-muted">
                                Weeks {topic.roadmapWeeks.join(', ')}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {badgeMeta ? (
                                <Badge variant={badgeMeta.variant}>{badgeMeta.label}</Badge>
                              ) : (
                                <Badge variant="default">New</Badge>
                              )}
                              <ArrowRight className="h-4 w-4 text-ink-muted" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: DIFFICULTY SELECTION */}
          {step === 'difficulty' && (
            <div className="space-y-5" data-testid="quiz-step-difficulty">
              <div className="rounded-2xl border-2 border-[#1F2430]/20 bg-poster-pink/45 p-4 dark:border-navy-border dark:bg-navy-elevated">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={language === 'java' ? 'red' : 'gold'}>
                    {language === 'java' ? 'Java' : 'JavaScript'}
                  </Badge>
                  <Badge variant="info">Fixed 5 MCQs</Badge>
                  {quizSource === 'ai' && <Badge variant="success">Fresh AI Mode</Badge>}
                </div>
                <h3 className="mt-2 font-display text-lg font-black text-ink">
                  {aiCustomTopicLabel || activeTopicMeta?.name || topicId}
                </h3>
                <p className="text-xs font-medium text-ink-muted">
                  {quizSource === 'ai'
                    ? 'Fresh AI questions generate honge · 5 XP/sahi + 10 bonus (max 30 AI XP/day) · Internet needed'
                    : 'Recent questions avoid kiye jaayenge · +5 XP per sahi jawab + 10 bonus on 5/5!'}
                </p>
              </div>

              <div>
                <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                  Choose difficulty
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'mixed',
                        title: 'Mixed',
                        subtitle: 'Balanced Easy + Medium (Recommended)',
                      },
                      {
                        id: 'easy',
                        title: 'Easy',
                        subtitle: 'Core syntax & output confidence',
                      },
                      {
                        id: 'medium',
                        title: 'Medium',
                        subtitle: 'Tricky scope, edge logic & bugs',
                      },
                    ] as const
                  ).map((mode) => {
                    const selected = difficultyMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={selected}
                        data-testid={`quiz-diff-${mode.id}`}
                        onClick={() => {
                          playSfx('pop');
                          setDifficultyMode(mode.id);
                        }}
                        className={`flex min-h-[82px] flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition ${
                          selected
                            ? 'border-[#1F2430] bg-month-2-tint shadow-[0_4px_0_#1F2430] dark:border-amber-300 dark:bg-navy-elevated'
                            : 'border-[#1F2430]/25 bg-white hover:bg-poster-pink/35 dark:border-navy-border dark:bg-navy-card'
                        }`}
                      >
                        <div className="font-display text-base font-black text-ink">
                          {mode.title}
                        </div>
                        <div className="text-xs font-medium text-ink-muted">{mode.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* AI LOADING STATE (Fixed min-height, zero layout shift) */}
          {step === 'ai-loading' && (
            <div
              data-testid="quiz-ai-loading"
              role="status"
              aria-live="polite"
              className="flex min-h-[360px] flex-col justify-between gap-4 rounded-2xl border-2 border-[#1F2430]/15 bg-poster-pink/35 p-5 dark:border-navy-border dark:bg-navy-elevated"
            >
              <div className="flex flex-wrap items-center gap-4">
                <Mascot mood="focused" size="sm" animate={!isOff} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={language === 'java' ? 'red' : 'gold'}>
                      {language === 'java' ? 'Java' : 'JavaScript'}
                    </Badge>
                    <Badge variant="info">Generating 5 AI MCQs</Badge>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-black text-ink sm:text-lg">
                    {aiCustomTopicLabel || activeTopicMeta?.name || topicId}
                  </h3>
                  <p className="text-xs font-medium text-ink-muted">
                    Gemini se verified MCQs ban rahe hain... max 15s wait · JavaScript code live sandbox-check hoga!
                  </p>
                </div>
              </div>

              <div className="space-y-2.5" aria-hidden="true">
                <div className="h-6 w-3/4 animate-pulse rounded-xl bg-[#1F2430]/12 dark:bg-white/15" />
                <div className="h-12 w-full animate-pulse rounded-2xl bg-[#1F2430]/10 dark:bg-white/10" />
                <div className="h-12 w-full animate-pulse rounded-2xl bg-[#1F2430]/10 dark:bg-white/10" />
                <div className="h-12 w-full animate-pulse rounded-2xl bg-[#1F2430]/10 dark:bg-white/10" />
                <div className="h-12 w-full animate-pulse rounded-2xl bg-[#1F2430]/10 dark:bg-white/10" />
              </div>

              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  data-testid="quiz-ai-cancel-btn"
                  onClick={() => {
                    aiAbortRef.current?.abort();
                    setStep('topic');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: ACTIVE QUESTION SCREEN */}
          {step === 'quiz' && currentItem && (
            <div className="space-y-4" data-testid="quiz-question-screen">
              {/* Top Dots + Waterfill + Mascot Reaction */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1F2430]/15 bg-poster-pink/40 px-3.5 py-2.5 dark:border-navy-border dark:bg-navy-elevated">
                <div className="flex items-center gap-3">
                  <WaterfillLogo
                    shape="drop"
                    size={40}
                    month={language === 'java' ? 1 : 2}
                    progress={answeredCount / Math.max(1, presented.length)}
                    enableTilt={false}
                    label={`Quiz progress ${answeredCount} of ${presented.length} answered`}
                  />
                  <div>
                    <div className="flex items-center gap-1.5" aria-label={`Question ${currentIndex + 1} of ${presented.length}`}>
                      {presented.map((_, idx) => {
                        const checked = checkedFlags[idx];
                        const ans = canonicalAnswers[idx];
                        const right = checked && ans === presented[idx].question.correctIndex;
                        return (
                          <span
                            key={idx}
                            className={`h-2.5 rounded-full transition-all ${
                              idx === currentIndex
                                ? 'w-6 bg-brand-red'
                                : right
                                  ? 'w-2.5 bg-emerald-500'
                                  : checked
                                    ? 'w-2.5 bg-rose-400'
                                    : 'w-2.5 bg-[#1F2430]/20 dark:bg-white/25'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-extrabold text-ink">
                      <span>
                        Q{currentIndex + 1} / {presented.length} ·{' '}
                        <span className="capitalize text-ink-muted">
                          {currentItem.question.difficulty}
                        </span>
                      </span>
                      {(currentItem.question.aiGenerated || quizSource === 'ai') && (
                        <Badge variant="info" data-testid="quiz-ai-badge">
                          AI Generated
                        </Badge>
                      )}
                    </div>
                    {(currentItem.question.aiGenerated || quizSource === 'ai') &&
                      language === 'java' && (
                        <p
                          data-testid="quiz-java-ai-note"
                          className="mt-0.5 text-[11px] font-semibold text-ink-muted"
                        >
                          AI-generated, verify if unsure
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    aria-live="polite"
                    className={`rounded-xl px-2.5 py-1 text-xs font-extrabold ${
                      !currentChecked
                        ? 'bg-white/80 text-ink dark:bg-navy-card'
                        : currentIsCorrect
                          ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
                          : 'bg-rose-500/20 text-rose-800 dark:text-rose-200'
                    }`}
                    data-testid="quiz-feedback-pill"
                  >
                    {quizMascotSpeech}
                  </span>
                  <Mascot mood={quizMascotMood} size="xs" animate={!isOff} />
                </div>
              </div>

              {/* Question Prompt & Optional Code Block */}
              <motion.div
                key={currentItem.question.id}
                animate={
                  isOff
                    ? undefined
                    : answerAnimState === 'wrong'
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : answerAnimState === 'correct'
                        ? { scale: [1, 1.015, 1] }
                        : undefined
                }
                transition={{ duration: 0.28 }}
                className="space-y-3"
              >
                <h3
                  className="font-display text-base font-extrabold leading-snug text-ink sm:text-lg"
                  data-testid="quiz-question-text"
                >
                  {currentItem.question.question}
                </h3>

                {currentItem.question.code && (
                  <QuizCodeBlock code={currentItem.question.code} language={language} />
                )}

                {/* 4 Options with radiogroup semantics */}
                <div
                  role="radiogroup"
                  aria-label="Quiz answer options"
                  className="grid grid-cols-1 gap-2.5 pt-1"
                >
                  {currentItem.shuffledOptions.map((optionText, displayIdx) => {
                    const canonicalIdx = currentItem.originalIndices[displayIdx];
                    const isChosen = currentChosenCanonical === canonicalIdx;
                    const isCorrectOption = canonicalIdx === currentItem.question.correctIndex;

                    let cardStyle =
                      'border-[#1F2430] bg-white hover:bg-poster-pink/40 shadow-[0_3px_0_#1F2430] active:translate-y-0.5 dark:border-navy-border dark:bg-navy-card dark:hover:bg-navy-elevated';

                    if (currentChecked) {
                      if (isCorrectOption) {
                        cardStyle =
                          'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-[0_3px_0_#059669] dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-100';
                      } else if (isChosen) {
                        cardStyle =
                          'border-rose-600 bg-rose-50 text-rose-950 shadow-[0_3px_0_#E11D48] dark:border-rose-400 dark:bg-rose-950/50 dark:text-rose-100';
                      } else {
                        cardStyle =
                          'border-[#1F2430]/20 bg-white/60 opacity-65 dark:border-white/10 dark:bg-navy-card/60';
                      }
                    }

                    return (
                      <button
                        key={displayIdx}
                        type="button"
                        role="radio"
                        aria-checked={isChosen}
                        disabled={currentChecked}
                        data-testid={`quiz-option-${displayIdx}`}
                        onClick={() => selectOption(displayIdx)}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold text-ink transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red disabled:cursor-default ${cardStyle}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1F2430]/30 bg-poster-pink/60 font-mono text-xs font-black text-ink dark:border-white/25 dark:bg-white/10">
                            {displayIdx + 1}
                          </span>
                          <span className="break-words">{optionText}</span>
                        </div>
                        {currentChecked && isCorrectOption && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300" />
                        )}
                        {currentChecked && isChosen && !isCorrectOption && (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-300" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </motion.div>

              {/* Explanation callout after checking / skipping */}
              {currentChecked && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="quiz-explanation-box"
                  className={`rounded-2xl border-2 p-3.5 text-xs leading-relaxed ${
                    currentIsCorrect
                      ? 'border-emerald-400 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/35 dark:text-emerald-100'
                      : 'border-amber-400 bg-month-2-tint/85 text-ink dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100'
                  }`}
                >
                  <span className="font-extrabold">Explanation: </span>
                  {currentItem.question.explanation}
                </div>
              )}

              {/* Report AI Question action */}
              {(currentItem.question.aiGenerated || quizSource === 'ai') && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {reportedQMap[currentItem.question.id] ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Question reported — thanks!
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid="quiz-report-question-btn"
                      onClick={() => setReportMenuOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#1F2430]/25 bg-white px-2.5 py-1.5 text-[11px] font-bold text-ink-muted hover:bg-poster-pink/40 hover:text-ink dark:border-navy-border dark:bg-navy-card"
                    >
                      <Flag className="h-3 w-3" aria-hidden="true" />
                      Report this question
                    </button>
                  )}

                  {reportMenuOpen && !reportedQMap[currentItem.question.id] && (
                    <div
                      data-testid="quiz-report-reasons"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {(
                        [
                          'Wrong answer',
                          "Code doesn't run",
                          'Unclear phrasing',
                          'Off-topic',
                        ] as const
                      ).map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            const q = currentItem.question;
                            const qHash =
                              q.questionHash ??
                              computeQuestionHash({
                                language: q.language,
                                question: q.question,
                                code: q.code,
                              });
                            setReportedQMap((prev) => ({ ...prev, [q.id]: true }));
                            setReportMenuOpen(false);
                            void reportQuestion({
                              questionHash: qHash,
                              language: q.language,
                              topicName: aiCustomTopicLabel || activeTopicMeta?.name || topicId,
                              questionText: q.question.slice(0, 400),
                              reason,
                            });
                          }}
                          className="rounded-lg border border-rose-400 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 5: RESULT SCREEN */}
          {step === 'result' && (
            <Suspense
              fallback={
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-xs font-semibold text-ink-muted">
                  Loading results &amp; related DSA...
                </div>
              }
            >
              <TopicQuizResultView
              language={language}
              topicId={topicId}
              topicName={aiCustomTopicLabel || activeTopicMeta?.name || topicId}
              difficultyMode={difficultyMode}
              quizSource={quizSource}
              aiDsaTopics={aiDsaTopics}
              questions={presented.map((p) => p.question)}
              canonicalAnswers={canonicalAnswers}
              score={lastScore}
              reward={lastReward}
              wrongCount={lastWrongIds.length}
              isRetryWrongOnly={isRetryWrongOnly}
              onReportQuestion={async (q, reason) => {
                const qHash =
                  q.questionHash ??
                  computeQuestionHash({
                    language: q.language,
                    question: q.question,
                    code: q.code,
                  });
                return reportQuestion({
                  questionHash: qHash,
                  language: q.language,
                  topicName: aiCustomTopicLabel || activeTopicMeta?.name || topicId,
                  questionText: q.question.slice(0, 400),
                  reason,
                });
              }}
              onRetryWrong={() => {
                if (lastWrongIds.length > 0) {
                  if (quizSource === 'ai') {
                    const wrongQs = presented
                      .map((p) => p.question)
                      .filter((q) => lastWrongIds.includes(q.id));
                    startRetryInlineQuestions(wrongQs);
                  } else {
                    void startQuiz({ retryIds: lastWrongIds });
                  }
                }
              }}
              onNewQuiz={() => setStep('language')}
              onBackToPlan={closeTopicQuiz}
              onReviseTopic={() => setStep('topic')}
              />
            </Suspense>
          )}

          {/* SPACED REVISION: REVISE WRONG QUESTIONS DECK */}
          {step === 'revise-wrong' && (
            <div className="space-y-4" data-testid="quiz-revise-wrong-deck">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-black text-ink">
                    Revise Wrong Quiz Questions
                  </h3>
                  <p className="text-xs text-ink-muted">
                    Practice missed questions or reschedule topics with 1 → 3 → 7 → 14 day spacing.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setStep('language')}>
                  New Quiz
                </Button>
              </div>

              {dueRevisions.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#1F2430]/20 p-6 text-center text-sm font-semibold text-ink-muted">
                  Saare missed quiz questions clear ho chuke hain — awesome consistency!
                </div>
              ) : (
                <div className="space-y-3">
                  {dueRevisions.map((stat) => {
                    const todayKey = formatDateKey(new Date());
                    const sampleQ = stat.wrongQuestionIds
                      .map((id) => sampleRevisionQuestions[id])
                      .find(Boolean);
                    return (
                      <div
                        key={stat.topicId}
                        className="rounded-2xl border-2 border-[#1F2430]/80 bg-white p-4 dark:border-navy-border dark:bg-navy-card"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <Badge variant={stat.language === 'java' ? 'red' : 'gold'}>
                                {stat.language === 'java' ? 'Java' : 'JS'}
                              </Badge>
                              <span className="font-display text-sm font-black text-ink">
                                {stat.topicName}
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-ink-muted">
                              {stat.wrongQuestionIds.length} missed question
                              {stat.wrongQuestionIds.length === 1 ? '' : 's'}
                              {stat.revisitNextAt ? ` · Next review: ${stat.revisitNextAt}` : ''}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                void startQuiz({
                                  targetLanguage: stat.language,
                                  targetTopicId: stat.topicId,
                                  retryIds: stat.wrongQuestionIds.slice(0, 5),
                                })
                              }
                              leftIcon={<Code2 className="h-3.5 w-3.5" />}
                            >
                              Practice missed
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const next = nextQuizRevisionSchedule({
                                  currentIntervalDays: stat.revisitIntervalDays,
                                  rating: 'easy',
                                  todayDateKey: todayKey,
                                });
                                void rescheduleRevision(stat.topicId, {
                                  wrongQuestionIds: stat.wrongQuestionIds,
                                  revisitNextAt: next.nextDateKey,
                                  revisitIntervalDays: next.intervalDays,
                                });
                                toast.success(`Rescheduled ${stat.topicName} for +${next.intervalDays}d`);
                              }}
                            >
                              Easy (+spaced)
                            </Button>
                          </div>
                        </div>

                        {sampleQ && (
                          <p className="mt-2 truncate rounded-xl bg-poster-pink/40 px-3 py-1.5 text-xs text-ink-muted dark:bg-white/5">
                            Sample: {sampleQ.question}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar (Difficulty & Quiz steps) */}
        {step === 'difficulty' && (
          <footer className="shrink-0 border-t-2 border-[#1F2430]/15 bg-white px-4 py-3 dark:border-navy-border dark:bg-[#151a26] sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" onClick={() => setStep('topic')}>
                Change topic
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  if (quizSource === 'ai') {
                    void launchAiQuiz({
                      topicLabel: aiCustomTopicLabel || activeTopicMeta?.name || topicId,
                      statsTopicId: topicId,
                      lang: language,
                      diff: difficultyMode,
                      forceFresh: freshAiToggle,
                    });
                  } else {
                    void startQuiz();
                  }
                }}
                disabled={loadingBankQuiz}
                rightIcon={<Sparkles className="h-4 w-4" />}
                data-testid="quiz-begin-btn"
              >
                {loadingBankQuiz
                  ? 'Loading questions...'
                  : quizSource === 'ai'
                    ? 'Generate 5 AI Questions'
                    : 'Start 5-Question Quiz'}
              </Button>
            </div>
          </footer>
        )}

        {step === 'quiz' && currentItem && (
          <footer className="shrink-0 border-t-2 border-[#1F2430]/15 bg-white px-4 py-3 dark:border-navy-border dark:bg-[#151a26] sm:px-6">
            <div className="flex items-center justify-between gap-3">
              {!currentChecked ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSkipQuestion}
                  leftIcon={<SkipForward className="h-4 w-4" />}
                  data-testid="quiz-skip-btn"
                >
                  Skip (counts wrong)
                </Button>
              ) : (
                <span className="text-xs font-bold text-ink-muted">
                  Press <kbd className="rounded border px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> to continue
                </span>
              )}

              <Button
                variant="primary"
                size="md"
                disabled={!currentChecked || savingResult}
                onClick={handleAdvanceQuestion}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                data-testid="quiz-next-btn"
              >
                {currentIndex + 1 < presented.length
                  ? 'Next'
                  : savingResult
                    ? 'Saving...'
                    : 'See Result'}
              </Button>
            </div>
          </footer>
        )}
      </div>
    </div>,
    document.body
  );
}
