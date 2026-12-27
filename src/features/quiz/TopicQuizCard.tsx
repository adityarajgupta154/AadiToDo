// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TEOMEFKOOX
import { ArrowRight, BrainCircuit, RotateCcw, Sparkles } from 'lucide-react';
import { MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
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
    <PaperCard
      tint="yellow"
      hero
      padding="md"
      data-testid={inBriefing ? 'briefing-topic-quiz-card' : 'today-topic-quiz-card'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-nb-ink/60 bg-nb-paper text-nb-red">
            <BrainCircuit className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="font-heading text-base font-bold text-nb-ink">
                Aaj ka topic test karo
              </h3>
              <StickerBadge tone="neutral">5 MCQs · +XP</StickerBadge>
            </div>
            <p className="text-xs text-nb-ink-2">
              Java topic chuno, 5 MCQs solve karo &amp; weak concepts spot karo.
            </p>
          </div>
        </div>

        <MarkerButton
          variant="primary"
          size="sm"
          onClick={() => launch()}
          data-testid={inBriefing ? 'briefing-start-quiz-btn' : 'start-topic-quiz-btn'}
        >
          <span>Start quiz</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </MarkerButton>
      </div>

      {/* Smart topic suggestions */}
      <div className="mt-3">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-nb-ink-2">
          <Sparkles className="h-3 w-3 text-nb-red" aria-hidden="true" />
          Suggested from today&apos;s plan
        </div>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => {
            const stat = quizStats[s.topicId];
            const meta = stat ? getMasteryBadgeMeta(stat.bestScore) : null;
            const shortName =
              QUIZ_TOPICS_BY_ID.get(s.topicId)?.name.replace(/\s*\(.*\)$/, '') ?? s.topicName;
            return (
              <button
                key={s.topicId}
                type="button"
                data-testid={`quiz-suggestion-${s.topicId}`}
                onClick={() => launch({ language: s.language, topicId: s.topicId })}
                className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-[10px] border border-nb-ink/60 bg-nb-paper px-3 py-1 text-left text-xs font-semibold text-nb-ink transition-colors hover:bg-nb-paper-2"
              >
                <span className="truncate">Java - {shortName}</span>
                {meta && (
                  <StickerBadge
                    tone={
                      meta.level === 'mastered'
                        ? 'sage'
                        : meta.level === 'developing'
                          ? 'yellow'
                          : 'rose'
                    }
                    className="px-1.5 py-0 text-[10px]"
                  >
                    {stat.bestScore}/5
                  </StickerBadge>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => launch()}
            data-testid="quiz-manual-pick-btn"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] border border-dashed border-nb-border bg-nb-paper/70 px-3 py-1 text-xs font-semibold text-nb-ink-2 transition-colors hover:border-nb-ink/60 hover:text-nb-ink"
          >
            Choose manually
          </button>
        </div>
      </div>

      {wrongQuestionTotal > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-nb-rose bg-[var(--tint-rose)] px-3 py-2 text-xs">
          <span className="font-semibold text-nb-ink">
            {wrongQuestionTotal} missed quiz {wrongQuestionTotal === 1 ? 'question' : 'questions'} ready for spaced revision
          </span>
          <button
            type="button"
            onClick={() => launch({ startMode: 'revise-wrong' })}
            data-testid="quiz-revise-wrong-btn"
            className="inline-flex items-center gap-1 rounded-[8px] border border-nb-ink/40 bg-nb-paper px-2.5 py-1 text-[11px] font-semibold text-nb-red hover:bg-nb-paper-2"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Revise wrong Qs
          </button>
        </div>
      )}
    </PaperCard>
  );
}
