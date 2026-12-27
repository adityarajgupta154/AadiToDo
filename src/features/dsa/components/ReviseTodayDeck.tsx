// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2P3UHFBUIC
import { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, ExternalLink, RotateCw, Sparkles } from 'lucide-react';
import { Badge, Button, Card, FlipCard3D, useToast } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { rescheduleLeetCodeRevision } from '@/lib/firestoreService';
import { playSfx } from '@/lib/soundPack';
import { useRoadmapStore } from '@/store/useRoadmapStore';
import type { LeetCodeQuestionDoc } from '@/types';
import { triggerHaptic } from '@/utils/haptics';
import { formatDateKey } from '@/utils/progress';
import {
  computeNextRevisionSchedule,
  getDueRevisions,
} from '@/utils/spacedRepetition';

export function ReviseTodayDeck({ questions }: { questions: LeetCodeQuestionDoc[] }) {
  const { user } = useAuth();
  const toast = useToast();
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);

  const todayKey = formatDateKey(new Date());
  const { dueQuestions } = useMemo(
    () => getDueRevisions({ questions, tasks: [], todayKey }),
    [questions, todayKey]
  );

  const current = dueQuestions[0] ?? null;

  const handleGrade = async (rating: 'easy' | 'hard') => {
    if (!user || !current || saving) return;
    setSaving(true);
    const { nextIntervalDays, nextDateKey } = computeNextRevisionSchedule(
      current.revisitIntervalDays,
      rating,
      new Date()
    );
    const nextStatus = rating === 'easy' ? 'Solved' : 'Revisit';

    const store = useRoadmapStore.getState();
    const prev = store.leetcode;
    store.setLeetcode(
      prev.map((q) =>
        q.id === current.id
          ? {
              ...q,
              status: nextStatus,
              revisitNextAt: nextDateKey,
              revisitIntervalDays: nextIntervalDays,
            }
          : q
      )
    );

    try {
      await rescheduleLeetCodeRevision(
        user.uid,
        current.id,
        nextDateKey,
        nextIntervalDays,
        nextStatus
      );
      playSfx(rating === 'easy' ? 'tick' : 'pop', true);
      triggerHaptic('complete');
      setFlipped(false);
      toast.success(
        `Scheduled "${current.title}" in ${nextIntervalDays}d (${nextDateKey}).`
      );
    } catch (err) {
      store.setLeetcode(prev);
      toast.error(err instanceof Error ? err.message : 'Failed to reschedule revision.');
    } finally {
      setSaving(false);
    }
  };

  if (dueQuestions.length === 0) {
    return (
      <Card
        accent="month6"
        padding="sm"
        data-testid="revise-today-empty"
        className="mb-4 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#1F2430] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-sm font-extrabold text-ink">
              Spaced Revision Deck: All caught up!
            </p>
            <p className="text-[11px] font-medium text-ink-muted">
              Mark any question as &ldquo;Revisit&rdquo; or &ldquo;Stuck&rdquo; to schedule [1, 3, 7, 14]-day recall cards here.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <section aria-label="Revise Today Spaced Repetition Deck" data-testid="revise-today-deck" className="mb-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-red/10 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-red">
            <CalendarClock className="h-3.5 w-3.5" />
            Revise Today · {dueQuestions.length} Due
          </span>
          <span className="text-[11px] font-semibold text-ink-muted">
            Intervals: 1d → 3d → 7d → 14d
          </span>
        </div>
      </div>

      {current && (
        <FlipCard3D
          flipped={flipped}
          front={
            <Card accent="gold" padding="md" className="cursor-pointer border-2 border-[#1F2430]">
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  playSfx('pop');
                  setFlipped(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFlipped(true);
                  }
                }}
                data-testid="revise-card-front"
                className="flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={current.difficulty === 'Hard' ? 'danger' : current.difficulty === 'Medium' ? 'gold' : 'success'}>
                      {current.difficulty}
                    </Badge>
                    <Badge variant="info">{current.status}</Badge>
                    <span className="text-[11px] font-bold text-ink-muted">
                      {current.weekId.toUpperCase()} · Interval {current.revisitIntervalDays ?? 1}d
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-red">
                    <RotateCw className="h-3.5 w-3.5" />
                    Tap to reveal recall notes
                  </span>
                </div>
                <h3 className="font-display text-lg font-black text-ink">
                  {current.number ? `#${current.number} ` : ''}
                  {current.title}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {current.topicTags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-poster-pink px-2 py-0.5 text-[11px] font-bold text-ink dark:bg-[#1B2440]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          }
          back={
            <Card accent="red" padding="md" className="border-2 border-[#1F2430]">
              <div data-testid="revise-card-back" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-red">
                    <Sparkles className="h-3.5 w-3.5" />
                    Approach &amp; Complexity
                  </span>
                  <div className="flex items-center gap-2">
                    {current.link && (
                      <a
                        href={current.link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-brand-red hover:underline"
                      >
                        Open Problem <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setFlipped(false)}
                      className="text-xs font-bold text-ink-muted hover:text-ink"
                    >
                      Flip Front
                    </button>
                  </div>
                </div>

                <p className="rounded-xl bg-poster-pink/60 p-3 text-xs font-medium text-ink dark:bg-[#1B2440]">
                  {current.approachNotes || 'No approach notes saved yet — walk through key invariants out loud!'}
                </p>
                {current.complexity && (
                  <p className="text-[11px] font-bold text-ink-muted">
                    Complexity: {current.complexity}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleGrade('hard')}
                    data-testid="revise-hard-btn"
                  >
                    Hard · Review Tomorrow (1d)
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleGrade('easy')}
                    data-testid="revise-easy-btn"
                  >
                    Easy · Advance (+
                    {computeNextRevisionSchedule(current.revisitIntervalDays, 'easy').nextIntervalDays}d)
                  </Button>
                </div>
              </div>
            </Card>
          }
        />
      )}
    </section>
  );
}
