import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Mascot, useToast } from '@/components/ui';
import type { MonthNumber } from '@/components/ui/monthThemes';
import {
  getProblemUrl,
  type CuratedProblem,
} from '@/data/leetcodeProblems';
import { pickRelatedDsaForAiTopics, pickRelatedDsaForTopic } from '@/data/topicToDsa';
import type { QuizDifficultyMode, QuizLanguage, QuizQuestion } from '@/data/quizBank/types';
import type { AllowedDsaTopic } from '@/utils/aiQuizShared';
import { useAuth } from '@/features/auth/useAuth';
import {
  DsaFormModal,
  type DsaFormPrefill,
} from '@/features/dsa/components/DsaFormModal';
import { useLeetCode, useRoadmapMetrics } from '@/hooks/useRoadmapData';
import {
  addLeetCodeQuestion,
  updateLeetCodeQuestion,
  type LeetCodeInput,
} from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { WaterfillLogo, useMotion } from '@/motion';
import type { QuizRewardResult } from '@/utils/topicQuiz';
import { findTrackedMatch } from '@/utils/practiceFinder';
import { formatDateKey } from '@/utils/progress';

interface TopicQuizResultViewProps {
  language: QuizLanguage;
  topicId: string;
  topicName: string;
  difficultyMode: QuizDifficultyMode;
  quizSource?: 'bank' | 'ai';
  aiDsaTopics?: AllowedDsaTopic[];
  questions: QuizQuestion[];
  canonicalAnswers: number[];
  score: number;
  reward: QuizRewardResult;
  wrongCount: number;
  isRetryWrongOnly: boolean;
  onReportQuestion?: (question: QuizQuestion, reason: string) => Promise<boolean>;
  onRetryWrong: () => void;
  onNewQuiz: () => void;
  onBackToPlan: () => void;
  onReviseTopic: () => void;
}

export function TopicQuizResultView({
  language,
  topicId,
  topicName,
  difficultyMode,
  quizSource = 'bank',
  aiDsaTopics = [],
  questions,
  canonicalAnswers,
  score,
  reward,
  wrongCount,
  isRetryWrongOnly,
  onReportQuestion,
  onRetryWrong,
  onNewQuiz,
  onBackToPlan,
  onReviseTopic,
}: TopicQuizResultViewProps) {
  const { user } = useAuth();
  const { questions: trackedQuestions } = useLeetCode();
  const { currentWeekIndex } = useRoadmapMetrics();
  const currentWeekId = `w${currentWeekIndex}`;
  const toast = useToast();
  const { level, reduced } = useMotion();
  const isOff = reduced || level === 'off';

  const total = Math.max(1, questions.length);
  const [displayScore, setDisplayScore] = useState(0);
  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [dsaModalOpen, setDsaModalOpen] = useState(false);
  const [dsaPrefill, setDsaPrefill] = useState<DsaFormPrefill | null>(null);
  const [busyProblemSlug, setBusyProblemSlug] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOff) return;
    let frame = 0;
    const start = performance.now();
    const duration = 550;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplayScore(Math.round(score * t));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isOff, score]);

  const shownScore = isOff ? score : displayScore;

  const ratio = score / total;
  const mood =
    ratio >= 1
      ? 'celebrating'
      : ratio >= 0.8
        ? 'cheering'
        : ratio >= 0.6
          ? 'happy'
          : 'thinking';

  const resultHeadline =
    ratio >= 1
      ? 'Shabash! Full 5/5 perfection!'
      : ratio >= 0.8
        ? 'Solid pakad! Concept strong hai.'
        : ratio >= 0.6
          ? 'Accha attempt! Thoda aur polish karo.'
          : 'Koi baat nahi — explanations padhke bounce back karo!';

  const effectiveScoreForDsa = isRetryWrongOnly ? Math.round(ratio * 5) : score;
  const dsaRec =
    quizSource === 'ai'
      ? pickRelatedDsaForAiTopics({
          dsaTopics: aiDsaTopics,
          language,
          topicName,
          score: effectiveScoreForDsa,
          difficultyMode,
          userQuestions: trackedQuestions,
        })
      : pickRelatedDsaForTopic({
          topicId,
          language,
          score: effectiveScoreForDsa,
          difficultyMode,
          userQuestions: trackedQuestions,
        });

  const handleOpenAddToTracker = (problem: CuratedProblem) => {
    playSfx('pop');
    setDsaPrefill({
      title: problem.title,
      link: getProblemUrl(problem.slug),
      number: problem.number,
      difficulty: problem.difficulty,
      topicTags: problem.topics,
      status: 'Revisit',
      weekId: currentWeekId,
    });
    setDsaModalOpen(true);
  };

  const handleMarkSolved = async (problem: CuratedProblem) => {
    if (!user) {
      toast.info('Sign in to track DSA problems in your roadmap.');
      return;
    }
    setBusyProblemSlug(problem.slug);
    try {
      const existing = findTrackedMatch(problem, trackedQuestions);
      const todayKey = formatDateKey(new Date());
      if (existing) {
        await updateLeetCodeQuestion(user.uid, existing.id, {
          title: existing.title,
          link: existing.link || getProblemUrl(problem.slug),
          number: existing.number ?? problem.number,
          difficulty: existing.difficulty,
          topicTags: existing.topicTags.length > 0 ? existing.topicTags : problem.topics,
          status: 'Solved',
          attempts: existing.attempts + 1,
          timeTakenMin: existing.timeTakenMin,
          approachNotes: existing.approachNotes,
          complexity: existing.complexity,
          weekId: existing.weekId || currentWeekId,
          solvedAt: existing.solvedAt || todayKey,
        });
      } else {
        await addLeetCodeQuestion(user.uid, {
          title: problem.title,
          link: getProblemUrl(problem.slug),
          number: problem.number,
          difficulty: problem.difficulty,
          topicTags: problem.topics,
          status: 'Solved',
          attempts: 1,
          timeTakenMin: 20,
          approachNotes: '',
          complexity: '',
          weekId: currentWeekId,
          solvedAt: todayKey,
        });
      }
      playSfx('tick');
      toast.success(`Marked #${problem.number} ${problem.title} as Solved!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update DSA tracker.');
    } finally {
      setBusyProblemSlug(null);
    }
  };

  const handleSaveTrackerModal = async (input: LeetCodeInput) => {
    if (!user) return;
    await addLeetCodeQuestion(user.uid, input);
    toast.success(`Added "${input.title}" to your DSA Tracker!`);
  };

  const monthTint: MonthNumber = language === 'java' ? 1 : 2;

  return (
    <div className="space-y-5" data-testid="quiz-result-screen">
      {/* Score Summary Banner */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-[#1F2430] bg-gradient-to-br from-poster-pink/70 via-white to-month-2-tint/60 p-4 dark:border-navy-border dark:bg-none dark:bg-navy-elevated sm:flex-row sm:p-5">
        <div className="flex items-center gap-4">
          <WaterfillLogo
            shape="drop"
            month={monthTint}
            size={68}
            progress={ratio}
            enableTilt={false}
            label={`Quiz score ${score} out of ${total}`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 leading-tight">
              <span
                className="font-display text-3xl font-black leading-none tabular-nums text-ink sm:text-4xl"
                data-testid="quiz-score-value"
              >
                {shownScore}/{total}
              </span>
              {reward.awardedXp > 0 && (
                <Badge variant="gold" data-testid="quiz-xp-earned">
                  +{reward.awardedXp} XP
                </Badge>
              )}
              {reward.cappedByDailyLimit && (
                <Badge variant="default">
                  {quizSource === 'ai' ? 'Daily 30 AI XP cap reached' : 'Daily 60 XP cap reached'}
                </Badge>
              )}
              {quizSource === 'ai' && <Badge variant="info">AI Generated</Badge>}
            </div>
            <p className="mt-3 text-sm font-extrabold leading-snug text-ink">{resultHeadline}</p>
            <p className="mt-1 text-xs font-medium text-ink-muted">
              {language === 'java' ? 'Java' : 'JavaScript'} · {topicName}
              {score === 5 && !isRetryWrongOnly && reward.awardedXp > 0
                ? ' · Includes +10 XP Perfect Bonus!'
                : ''}
            </p>
            {quizSource === 'ai' && language === 'java' && (
              <p className="mt-1 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                AI-generated Java snippets are not compiled server-side — verify if unsure.
              </p>
            )}
          </div>
        </div>

        <Mascot mood={mood} size="md" />
      </div>

      {/* Primary Result Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {wrongCount > 0 && (
          <Button
            variant="gold"
            size="sm"
            onClick={onRetryWrong}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            data-testid="quiz-retry-wrong-btn"
          >
            Retry wrong ones ({wrongCount})
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={onNewQuiz}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          data-testid="quiz-new-quiz-btn"
        >
          New quiz
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={onBackToPlan}
          data-testid="quiz-back-to-plan-btn"
        >
          Back to plan
        </Button>
      </div>

      {/* Collapsible Question Review */}
      <div className="rounded-2xl border-2 border-[#1F2430]/20 bg-white dark:border-navy-border dark:bg-navy-card">
        <button
          type="button"
          onClick={() => setReviewExpanded((prev) => !prev)}
          aria-expanded={reviewExpanded}
          data-testid="quiz-toggle-review-btn"
          className="flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-extrabold text-ink hover:bg-poster-pink/35 dark:hover:bg-white/5"
        >
          <span>Review all {questions.length} questions &amp; explanations</span>
          {reviewExpanded ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </button>

        {reviewExpanded && (
          <div className="divide-y divide-[#1F2430]/10 border-t border-[#1F2430]/10 px-4 py-2 dark:divide-white/10 dark:border-white/10">
            {questions.map((q, idx) => {
              const chosen = canonicalAnswers[idx] ?? -1;
              const isCorrect = chosen === q.correctIndex;
              return (
                <div key={q.id} className="space-y-1.5 py-3 text-xs">
                  <div className="flex items-start gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-ink">
                        Q{idx + 1}. {q.question}
                      </p>
                      <p className="mt-1 text-ink-muted">
                        Your answer:{' '}
                        <span className={isCorrect ? 'font-bold text-emerald-700 dark:text-emerald-300' : 'font-bold text-rose-700 dark:text-rose-300'}>
                          {chosen >= 0 ? q.options[chosen] : 'Skipped'}
                        </span>
                        {!isCorrect && (
                          <>
                            {' · Correct: '}
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              {q.options[q.correctIndex]}
                            </span>
                          </>
                        )}
                      </p>
                      <p className="mt-1 rounded-lg bg-poster-pink/45 px-2.5 py-1.5 font-medium text-ink dark:bg-white/5">
                        {q.explanation}
                      </p>
                      {q.aiGenerated && onReportQuestion && (
                        <div className="mt-1.5 flex justify-end">
                          {reportedIds[q.id] ? (
                            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                              Reported — thank you!
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await onReportQuestion(q, 'Incorrect or unclear AI question');
                                if (ok) {
                                  setReportedIds((prev) => ({ ...prev, [q.id]: true }));
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#1F2430]/20 px-2 py-0.5 text-[11px] font-bold text-ink-muted hover:bg-poster-pink/50 hover:text-ink dark:border-white/15"
                            >
                              <Flag className="h-3 w-3" />
                              Report question
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3: Practice this now (Related DSA Links from verified dataset) */}
      <div
        className="rounded-2xl border-2 border-[#1F2430] bg-poster-pink/35 p-4 dark:border-navy-border dark:bg-navy-elevated"
        data-testid="quiz-related-dsa-section"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-brand-red" aria-hidden="true" />
              <h3 className="font-display text-base font-extrabold text-ink">
                Practice this now
              </h3>
            </div>
            <p className="text-xs font-semibold text-ink-muted">{dsaRec.languagePrompt}</p>
          </div>
          {dsaRec.suggestRevision && (
            <Button variant="outline" size="sm" onClick={onReviseTopic}>
              Revise this topic
            </Button>
          )}
        </div>

        {dsaRec.note && (
          <p className="mt-2 rounded-xl border border-[#1F2430]/15 bg-white/80 px-3 py-2 text-xs font-medium text-ink dark:border-white/10 dark:bg-navy-card">
            {dsaRec.note}
          </p>
        )}

        {dsaRec.orderedProblems.length > 0 && (
          <div className="mt-3 space-y-2">
            {dsaRec.orderedProblems.map((prob) => {
              const tracked = findTrackedMatch(prob, trackedQuestions);
              const isSolved = tracked?.status === 'Solved';
              const isBusy = busyProblemSlug === prob.slug;
              return (
                <div
                  key={prob.slug}
                  data-testid={`quiz-dsa-item-${prob.slug}`}
                  className="flex flex-col gap-2 rounded-xl border-2 border-[#1F2430]/20 bg-white p-3 dark:border-navy-border dark:bg-navy-card sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black tabular-nums text-ink-muted">
                        #{prob.number}
                      </span>
                      <span className="font-display text-sm font-extrabold text-ink">
                        {prob.title}
                      </span>
                      <Badge
                        variant={
                          prob.difficulty === 'Easy'
                            ? 'success'
                            : prob.difficulty === 'Medium'
                              ? 'gold'
                              : 'red'
                        }
                      >
                        {prob.difficulty}
                      </Badge>
                      {isSolved && <Badge variant="success">Solved</Badge>}
                      {tracked && !isSolved && <Badge variant="info">Tracked</Badge>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={getProblemUrl(prob.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#1F2430]/25 px-2.5 py-1 text-xs font-bold text-ink hover:bg-poster-pink/40 dark:border-white/20 dark:hover:bg-white/10"
                    >
                      Open on LeetCode
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {!tracked && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAddToTracker(prob)}
                        leftIcon={<Plus className="h-3 w-3" />}
                        data-testid={`quiz-add-dsa-${prob.slug}`}
                      >
                        Add to tracker
                      </Button>
                    )}
                    {!isSolved && (
                      <Button
                        variant="gold"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleMarkSolved(prob)}
                        leftIcon={<CheckCircle2 className="h-3 w-3" />}
                        data-testid={`quiz-solve-dsa-${prob.slug}`}
                      >
                        {isBusy ? 'Saving...' : 'Mark solved'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}

            {dsaRec.stretchProblem && (
              <div className="pt-1">
                <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-red">
                  Stretch challenge (unlocked with {score}/5!)
                </div>
                <div className="flex flex-col gap-2 rounded-xl border-2 border-brand-red/40 bg-white p-3 dark:bg-navy-card sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black tabular-nums text-ink-muted">
                      #{dsaRec.stretchProblem.number}
                    </span>
                    <span className="font-display text-sm font-extrabold text-ink">
                      {dsaRec.stretchProblem.title}
                    </span>
                    <Badge variant="red">{dsaRec.stretchProblem.difficulty}</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={getProblemUrl(dsaRec.stretchProblem.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#1F2430]/25 px-2.5 py-1 text-xs font-bold text-ink hover:bg-poster-pink/40 dark:border-white/20"
                    >
                      Open on LeetCode
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {!findTrackedMatch(dsaRec.stretchProblem, trackedQuestions) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenAddToTracker(dsaRec.stretchProblem!)}
                        leftIcon={<Plus className="h-3 w-3" />}
                      >
                        Add to tracker
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-3 flex justify-end">
          <a
            href={dsaRec.fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="quiz-dsa-fallback-link"
            className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-red hover:underline"
          >
            {dsaRec.fallbackLabel}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <DsaFormModal
        open={dsaModalOpen}
        onClose={() => {
          setDsaModalOpen(false);
          setDsaPrefill(null);
        }}
        onSave={handleSaveTrackerModal}
        prefillQuestion={dsaPrefill}
        existingQuestions={trackedQuestions}
        defaultWeekId={currentWeekId}
      />
    </div>
  );
}
