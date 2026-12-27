// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-YLCN7KE4MG
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ExternalLink, Plus, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { WEEK_DSA_TOPICS } from '@/data/dailyBriefing';
import { DIFFICULTY_BADGE, DSA_STATUS_BADGE } from '@/features/dsa/dsaConstants';
import { useLeetCode } from '@/hooks/useRoadmapData';
import { useRoadmapStore } from '@/store/useRoadmapStore';

interface WeekDsaPanelProps {
  weekId: string;
  practiceFinderSlot?: ReactNode;
}

export function WeekDsaPanel({ weekId, practiceFinderSlot }: WeekDsaPanelProps) {
  const { questions, loading } = useLeetCode();
  const openPracticeFinder = useRoadmapStore((s) => s.openPracticeFinder);
  const weekQuestions = questions.filter((q) => q.weekId === weekId);
  const solvedCount = weekQuestions.filter((q) => q.status === 'Solved').length;
  const weekTopic = WEEK_DSA_TOPICS[weekId] ?? 'Array';

  return (
    <Card accent="red" radius="md">
      <div className="flex flex-col gap-3 border-b border-black/5 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-extrabold text-ink">
              DSA This Week ({weekId.toUpperCase()})
            </h2>
            <p className="text-xs text-ink-muted">
              {solvedCount} solved · {weekQuestions.length} total logged · Topic: {weekTopic}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {practiceFinderSlot ?? (
            <Button
              variant="gold"
              size="sm"
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={() => openPracticeFinder(weekTopic)}
              className="min-h-[42px] sm:min-h-[34px]"
            >
              Practice Finder
            </Button>
          )}
          <Link to="/dsa">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              className="min-h-[42px] sm:min-h-[34px]"
            >
              Open DSA Tracker
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <p className="mt-3 text-xs text-ink-muted">Loading week questions...</p>
      ) : weekQuestions.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">
          No DSA questions linked to {weekId.toUpperCase()} yet. Tap{' '}
          <strong>Practice Finder</strong> to browse {weekTopic} problems!
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {weekQuestions.map((q) => (
            <li
              key={q.id}
              className="flex flex-col gap-2 rounded-xl border border-black/5 bg-poster-pink/45 px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <span className="min-w-0 [overflow-wrap:break-word]">
                    {q.number ? `#${q.number} ` : ''}
                    {q.title}
                  </span>
                  {q.link && (
                    <a
                      href={q.link}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${q.title}`}
                      className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-brand-red hover:bg-white hover:text-brand-red-deep"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
                {q.topicTags.length > 0 && (
                  <div className="mt-0.5 text-xs text-ink-muted">
                    {q.topicTags.join(' · ')}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={DIFFICULTY_BADGE[q.difficulty]}>{q.difficulty}</Badge>
                <Badge variant={DSA_STATUS_BADGE[q.status]}>{q.status}</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
