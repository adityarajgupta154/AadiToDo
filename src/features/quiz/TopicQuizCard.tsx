import { ArrowRight, BrainCircuit, RotateCcw, Sparkles } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { QUIZ_TOPICS_BY_ID } from '@/data/quizBank/catalog';
import { useQuizStats, useRoadmapMetrics, useTasks } from '@/hooks/useRoadmapData';
import { playSfx } from '@/lib/soundPack';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import {
  extractSmartQuizSuggestions,
  getDueQuizRevisions,
  getMasteryBadgeMeta,
} from '@/utils/topicQuiz';

interface TopicQuizCardProps {
  inBriefing?: boolean;
  onLaunched?: () => void;
}

export function TopicQuizCard({ inBriefing = false, onLaunched }: TopicQuizCardProps) {
  const { tasks } = useTasks();
  const { currentWeekIndex } = useRoadmapMetrics();
  const currentWeekId = `w${currentWeekIndex}`;
  const quizStats = useQuizStats();
  const openTopicQuiz = useRoadmapStore((s) => s.openTopicQuiz);

  const suggestions = extractSmartQuizSuggestions(tasks, currentWeekId, 3);
  const dueRevisions = getDueQuizRevisions(quizStats);
  const wrongQuestionTotal = dueRevisions.reduce(
    (sum, s) => sum + (s.wrongQuestionIds?.length ?? 0),
    0
  );

  const launch = (opts?: Parameters<typeof openTopicQuiz>[0]) => {
    playSfx('pop');
    openTopicQuiz(opts);
    onLaunched?.();
  };

  return (
    <div
      data-testid={inBriefing ? 'briefing-topic-quiz-card' : 'today-topic-quiz-card'}
      className="rounded-2xl border-2 border-[#1F2430] bg-gradient-to-br from-white via-poster-pink/40 to-month-2-tint/55 p-4 shadow-[0_3px_0_rgba(31,36,48,0.14)] dark:border-navy-border dark:bg-none dark:bg-navy-card sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#1F2430] bg-month-2 text-ink shadow-[0_2px_0_#1F2430]">
            <BrainCircuit className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-display text-base font-extrabold text-ink">
                Aaj ka topic test karo
              </h3>
              <Badge variant="gold">5 MCQs · +XP</Badge>
            </div>
            <p className="text-xs font-medium text-ink-muted">
              Java ya JS topic chuno, 5 MCQs solve karo &amp; weak concepts spot karo.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => launch()}
          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          data-testid={inBriefing ? 'briefing-start-quiz-btn' : 'start-topic-quiz-btn'}
        >
          Start quiz
        </Button>
      </div>

      {/* Smart topic suggestions extracted from pending Java / JS tasks */}
      <div className="mt-3">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
          <Sparkles className="h-3 w-3 text-brand-red" aria-hidden="true" />
          Suggested from today&apos;s plan
        </div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const stat = quizStats[s.topicId];
            const langLabel = s.language === 'java' ? 'Java' : 'JS';
            const meta = stat ? getMasteryBadgeMeta(stat.bestScore) : null;
            const shortName = QUIZ_TOPICS_BY_ID.get(s.topicId)?.name.replace(/\s*\(.*\)$/, '') ?? s.topicName;
            return (
              <button
                key={s.topicId}
                type="button"
                data-testid={`quiz-suggestion-${s.topicId}`}
                onClick={() => launch({ language: s.language, topicId: s.topicId })}
                className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-xl border-2 border-[#1F2430]/80 bg-white px-3 py-1 text-left text-xs font-extrabold text-ink shadow-[0_2px_0_rgba(31,36,48,0.16)] transition hover:-translate-y-0.5 hover:bg-month-2-tint dark:border-amber-300/40 dark:bg-[#1B2440] dark:hover:bg-[#233055]"
              >
                <span className="truncate">
                  {langLabel} - {shortName}
                </span>
                {meta && (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                      meta.level === 'mastered'
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : meta.level === 'developing'
                          ? 'bg-amber-400/25 text-amber-800 dark:text-amber-200'
                          : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {stat.bestScore}/5
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => launch()}
            data-testid="quiz-manual-pick-btn"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-dashed border-[#1F2430]/35 bg-white/70 px-3 py-1 text-xs font-bold text-ink-muted transition hover:border-[#1F2430] hover:text-ink dark:border-white/25 dark:bg-white/5"
          >
            Choose manually
          </button>
        </div>
      </div>

      {wrongQuestionTotal > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/70 bg-rose-50/80 px-3 py-2 text-xs dark:border-rose-500/35 dark:bg-rose-950/30">
          <span className="font-bold text-rose-900 dark:text-rose-200">
            {wrongQuestionTotal} missed quiz {wrongQuestionTotal === 1 ? 'question' : 'questions'} ready for spaced revision
          </span>
          <button
            type="button"
            onClick={() => launch({ startMode: 'revise-wrong' })}
            data-testid="quiz-revise-wrong-btn"
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-rose-700 shadow-sm hover:bg-rose-100 dark:bg-[#1B2440] dark:text-rose-200"
          >
            <RotateCcw className="h-3 w-3" />
            Revise wrong Qs
          </button>
        </div>
      )}
    </div>
  );
}
