// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-SH2XDE2P2A
import { useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, Minus, Plus, Search, Tags } from 'lucide-react';
import { BottomSheet, Button, Modal } from '@/components/ui';
import { SEED_WEEKS } from '@/data/roadmapMeta';
import type { LeetCodeInput } from '@/lib/firestoreService';
import type { Difficulty, DsaStatus, LeetCodeQuestionDoc } from '@/types';
import { formatDateKey } from '@/utils/progress';
import { DSA_TOPIC_TAGS } from '../dsaConstants';

export interface DsaFormPrefill {
  title?: string;
  link?: string;
  number?: number;
  difficulty?: Difficulty;
  topicTags?: string[];
  weekId?: string;
  status?: DsaStatus | '';
}

interface DsaFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: LeetCodeInput) => Promise<void>;
  initialQuestion?: LeetCodeQuestionDoc | null;
  prefillQuestion?: DsaFormPrefill | null;
  existingQuestions: LeetCodeQuestionDoc[];
  defaultWeekId: string;
}

const INPUT_CLASS =
  'w-full min-h-[44px] rounded-xl border border-poster-border bg-white px-3 py-2 text-base text-ink focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-brand-red/20 sm:text-sm';

function isValidOptionalUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function DsaFormModal({
  open,
  onClose,
  onSave,
  initialQuestion,
  prefillQuestion,
  existingQuestions,
  defaultWeekId,
}: DsaFormModalProps) {
  const [title, setTitle] = useState('');
  const [number, setNumber] = useState('');
  const [link, setLink] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [status, setStatus] = useState<DsaStatus | ''>('Solved');
  const [topicTags, setTopicTags] = useState<string[]>(['Array']);
  const [attempts, setAttempts] = useState('1');
  const [timeTakenMin, setTimeTakenMin] = useState('25');
  const [complexity, setComplexity] = useState('');
  const [weekId, setWeekId] = useState(defaultWeekId);
  const [solvedAt, setSolvedAt] = useState(formatDateKey(new Date()));
  const [approachNotes, setApproachNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Mobile searchable topic-tags BottomSheet state
  const [tagsSheetOpen, setTagsSheetOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState('');

  const formSyncKey = open
    ? `open|${initialQuestion?.id ?? 'new'}|${prefillQuestion?.title ?? ''}|${defaultWeekId}`
    : 'closed';
  const [prevFormSyncKey, setPrevFormSyncKey] = useState('');
  if (formSyncKey !== prevFormSyncKey) {
    setPrevFormSyncKey(formSyncKey);
    if (!open) {
      setTagsSheetOpen(false);
      setTagSearch('');
    } else {
      setError('');
      if (initialQuestion) {
        setTitle(initialQuestion.title);
        setNumber(initialQuestion.number ? String(initialQuestion.number) : '');
        setLink(initialQuestion.link);
        setDifficulty(initialQuestion.difficulty);
        setStatus(initialQuestion.status);
        setTopicTags(initialQuestion.topicTags);
        setAttempts(String(initialQuestion.attempts));
        setTimeTakenMin(String(initialQuestion.timeTakenMin));
        setComplexity(initialQuestion.complexity);
        setWeekId(initialQuestion.weekId || defaultWeekId);
        setSolvedAt(initialQuestion.solvedAt || formatDateKey(new Date()));
        setApproachNotes(initialQuestion.approachNotes);
      } else if (prefillQuestion) {
        setTitle(prefillQuestion.title ?? '');
        setNumber(prefillQuestion.number ? String(prefillQuestion.number) : '');
        setLink(prefillQuestion.link ?? '');
        setDifficulty(prefillQuestion.difficulty ?? 'Medium');
        setStatus(prefillQuestion.status ?? '');
        setTopicTags(prefillQuestion.topicTags ?? ['Array']);
        setAttempts('1');
        setTimeTakenMin('25');
        setComplexity('');
        setWeekId(prefillQuestion.weekId || defaultWeekId);
        setSolvedAt(formatDateKey(new Date()));
        setApproachNotes('');
      } else {
        setTitle('');
        setNumber('');
        setLink('');
        setDifficulty('Medium');
        setStatus('Solved');
        setTopicTags(['Array']);
        setAttempts('1');
        setTimeTakenMin('25');
        setComplexity('');
        setWeekId(defaultWeekId);
        setSolvedAt(formatDateKey(new Date()));
        setApproachNotes('');
      }
    }
  }

  const duplicateMatch = useMemo(() => {
    const clean = title.trim().toLowerCase();
    if (!clean) return null;
    return existingQuestions.find(
      (q) => q.id !== initialQuestion?.id && q.title.trim().toLowerCase() === clean
    );
  }, [title, existingQuestions, initialQuestion?.id]);

  const filteredSheetTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    if (!q) return DSA_TOPIC_TAGS;
    return DSA_TOPIC_TAGS.filter((t) => t.toLowerCase().includes(q));
  }, [tagSearch]);

  const toggleTag = (tag: string) => {
    setTopicTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const stepAttempts = (delta: number) => {
    const next = Math.max(1, (Number(attempts) || 1) + delta);
    setAttempts(String(next));
  };

  const stepMinutes = (delta: number) => {
    const next = Math.max(0, (Number(timeTakenMin) || 0) + delta);
    setTimeTakenMin(String(next));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Question title is required.');
      return;
    }
    if (!status) {
      setError('Please select a status (Solved, Revisit, or Stuck).');
      return;
    }
    if (!isValidOptionalUrl(link)) {
      setError('Enter a valid URL starting with http:// or https://.');
      return;
    }
    const parsedAttempts = Number(attempts);
    const parsedTime = Number(timeTakenMin);
    if (Number.isNaN(parsedAttempts) || parsedAttempts < 1) {
      setError('Attempts must be at least 1.');
      return;
    }
    if (Number.isNaN(parsedTime) || parsedTime < 0) {
      setError('Time taken cannot be negative.');
      return;
    }
    const parsedNum = number.trim() ? Number(number.trim()) : undefined;
    if (parsedNum !== undefined && (!Number.isInteger(parsedNum) || parsedNum <= 0)) {
      setError('LeetCode number must be a positive integer.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        link: link.trim(),
        number: parsedNum,
        difficulty,
        topicTags,
        status,
        attempts: parsedAttempts,
        timeTakenMin: parsedTime,
        approachNotes: approachNotes.trim(),
        complexity: complexity.trim(),
        weekId,
        solvedAt,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        size="lg"
        title={initialQuestion ? 'Edit DSA Question' : 'Log LeetCode / DSA Question'}
        description="Track patterns, complexity, attempts, and link directly to your roadmap week."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] sm:min-h-[38px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="dsa-form"
              variant="primary"
              loading={saving}
              className="min-h-[48px] flex-1 sm:min-h-[38px] sm:flex-none"
            >
              {initialQuestion ? 'Save Changes' : 'Add Question'}
            </Button>
          </>
        }
      >
        <form id="dsa-form" onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-poster-border bg-month-1-tint px-3.5 py-2.5 text-sm font-semibold text-brand-red-deep">
              {error}
            </div>
          )}

          {duplicateMatch && (
            <div className="flex items-start gap-2 rounded-xl border border-[#F8DC88] bg-month-2-tint px-3.5 py-2.5 text-xs font-semibold text-[#7A4900]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Duplicate title warning: &ldquo;{duplicateMatch.title}&rdquo; is already logged in{' '}
                {duplicateMatch.weekId.toUpperCase()} ({duplicateMatch.status}). You can still save
                if intentional.
              </span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="sm:col-span-3">
              <label htmlFor="dsa-title" className="mb-1 block text-xs font-bold text-ink">
                Question Title *
              </label>
              <input
                id="dsa-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Two Sum / LRU Cache"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="dsa-number" className="mb-1 block text-xs font-bold text-ink">
                LeetCode #
              </label>
              <input
                id="dsa-number"
                type="number"
                min={1}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="1"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="dsa-link" className="mb-1 block text-xs font-bold text-ink">
              Problem URL
            </label>
            <input
              id="dsa-link"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://leetcode.com/problems/two-sum/"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="dsa-diff" className="mb-1 block text-xs font-bold text-ink">
                Difficulty
              </label>
              <select
                id="dsa-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className={INPUT_CLASS}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label htmlFor="dsa-status" className="mb-1 block text-xs font-bold text-ink">
                Status
              </label>
              <select
                id="dsa-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DsaStatus | '')}
                className={INPUT_CLASS}
              >
                <option value="">-- Select status --</option>
                <option value="Solved">Solved</option>
                <option value="Revisit">Revisit</option>
                <option value="Stuck">Stuck</option>
              </select>
            </div>

            <div>
              <label htmlFor="dsa-week" className="mb-1 block text-xs font-bold text-ink">
                Roadmap Week
              </label>
              <select
                id="dsa-week"
                value={weekId}
                onChange={(e) => setWeekId(e.target.value)}
                className={INPUT_CLASS}
              >
                {SEED_WEEKS.map((w) => (
                  <option key={w.id} value={w.id}>
                    W{w.index} (M{w.month})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dsa-date" className="mb-1 block text-xs font-bold text-ink">
                Solved Date
              </label>
              <input
                id="dsa-date"
                type="date"
                value={solvedAt}
                onChange={(e) => setSolvedAt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Numeric steppers for Attempts & Time Taken + Complexity */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="dsa-attempts" className="mb-1 block text-xs font-bold text-ink">
                Attempts
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-poster-border bg-poster-pink/40 p-1">
                <button
                  type="button"
                  aria-label="Decrease attempts"
                  onClick={() => stepAttempts(-1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="dsa-attempts"
                  type="number"
                  min={1}
                  value={attempts}
                  onChange={(e) => setAttempts(e.target.value)}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg bg-white px-2 py-2 text-center text-base font-bold tabular-nums text-ink focus:outline-none sm:min-h-0 sm:py-1.5 sm:text-sm"
                />
                <button
                  type="button"
                  aria-label="Increase attempts"
                  onClick={() => stepAttempts(1)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="dsa-time" className="mb-1 block text-xs font-bold text-ink">
                Time Taken (min)
              </label>
              <div className="flex items-center gap-1.5 rounded-xl border border-poster-border bg-poster-pink/40 p-1">
                <button
                  type="button"
                  aria-label="Decrease time by 5 minutes"
                  onClick={() => stepMinutes(-5)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="dsa-time"
                  type="number"
                  min={0}
                  value={timeTakenMin}
                  onChange={(e) => setTimeTakenMin(e.target.value)}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg bg-white px-2 py-2 text-center text-base font-bold tabular-nums text-ink focus:outline-none sm:min-h-0 sm:py-1.5 sm:text-sm"
                />
                <button
                  type="button"
                  aria-label="Increase time by 5 minutes"
                  onClick={() => stepMinutes(5)}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-white text-ink hover:bg-month-1-tint"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="dsa-complexity" className="mb-1 block text-xs font-bold text-ink">
                Complexity (Time / Space)
              </label>
              <input
                id="dsa-complexity"
                type="text"
                value={complexity}
                onChange={(e) => setComplexity(e.target.value)}
                placeholder="O(n) / O(n)"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Topic Tags: Searchable BottomSheet trigger on mobile, inline picker on md+ */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-ink">
              Topic Tags ({topicTags.length} selected)
            </span>

            <div className="space-y-2 md:hidden">
              <Button
                type="button"
                variant="outline"
                size="md"
                leftIcon={<Tags className="h-4 w-4" />}
                onClick={() => setTagsSheetOpen(true)}
                className="min-h-[44px] w-full justify-between"
              >
                <span>Choose Topic Tags ({topicTags.length})</span>
              </Button>
              {topicTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {topicTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand-red px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <span>{tag}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden flex-wrap gap-1.5 md:flex">
              {DSA_TOPIC_TAGS.map((tag) => {
                const active = topicTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-brand-red bg-brand-red text-white'
                        : 'border-gray-200 bg-gray-50 text-ink-muted hover:border-poster-border hover:text-ink'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="dsa-notes" className="mb-1 block text-xs font-bold text-ink">
              Approach Notes (Markdown supported)
            </label>
            <textarea
              id="dsa-notes"
              rows={3}
              value={approachNotes}
              onChange={(e) => setApproachNotes(e.target.value)}
              placeholder="Key intuition, edge cases, or why to revisit..."
              className={INPUT_CLASS}
            />
          </div>
        </form>
      </Modal>

      {/* Mobile Searchable Topic Tags BottomSheet */}
      <BottomSheet
        open={tagsSheetOpen}
        onClose={() => setTagsSheetOpen(false)}
        title="Select Topic Tags"
        description={`${topicTags.length} selected`}
        footer={
          <Button
            type="button"
            variant="primary"
            className="min-h-[44px] w-full"
            onClick={() => setTagsSheetOpen(false)}
          >
            Done ({topicTags.length} selected)
          </Button>
        }
      >
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
              placeholder="Search topic tag (e.g. DP, Graph, Tree)..."
              aria-label="Filter topic tags"
              className="min-h-[44px] w-full rounded-xl border border-poster-border bg-white py-2 pl-9 pr-3 text-base text-ink focus:border-brand-red focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filteredSheetTags.map((tag) => {
              const active = topicTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'border-brand-red bg-brand-red text-white shadow-sm'
                      : 'border-poster-border/60 bg-poster-pink/40 text-ink hover:bg-month-1-tint'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
