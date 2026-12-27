// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3EKWPWWJGR
import type { SeedTask, TaskTrack } from '@/types';
import {
  CODEHELP_JAVA_PLAYLIST,
  START_LECTURE,
  getCodehelpLectureUrl,
  type CodehelpLecture,
} from './codehelpJava';

/**
 * Single knob to raise the minimum weekly lecture budget across W2–W24 later.
 * Default 0 = strictly match the total minutes of ALL removed old Java/DSA tasks per week.
 */
export const PLAYLIST_MIN_WEEKLY_MINUTES = 0;

/** Max allowed minutes over a week's budget when packing a lecture sequentially. */
export const MAX_WEEKLY_BUDGET_OVERFLOW_MIN = 15;

/** Exact minutes of ALL removed pre-PL1 Java/DSA tasks (study/practice/revise/build) per week W2–W24. */
export const REPLACED_WEEKLY_BUDGETS: Record<string, number> = {
  w2: 510,
  w3: 540,
  w4: 315,
  w5: 300,
  w6: 240,
  w7: 240,
  w8: 255,
  w9: 120,
  w10: 120,
  w11: 120,
  w12: 120,
  w13: 150,
  w14: 150,
  w15: 225,
  w16: 150,
  w17: 120,
  w18: 120,
  w19: 120,
  w20: 120,
  w21: 120,
  w22: 120,
  w23: 120,
  w24: 120,
};

export const WEEKLY_REVISION_MINUTES = 45;

export const A2Z_SECTION_LABELS: Record<string, string> = {
  'beginner-problems': 'Beginner Problems',
  sorting: 'Sorting',
  arrays: 'Arrays',
  hashing: 'Hashing',
  'binary-search': 'Binary Search',
  'strings-basic-and-medium': 'Strings (Basic and Medium)',
  recursion: 'Recursion',
  'linked-list': 'Linked-List',
  'bit-manipulation': 'Bit Manipulation',
  'stack-queues': 'Stack / Queues',
  'binary-trees': 'Binary Trees',
  maths: 'Maths',
};

export interface ScheduledPlaylistTask extends SeedTask {
  defaultNotes?: string;
}

export interface PlaylistWeekSummary {
  weekId: string;
  budgetMin: number;
  addedMin: number;
  lectureNos: number[];
  taskIds: string[];
}

export interface PlaylistScheduleResult {
  tasks: ScheduledPlaylistTask[];
  backlog: CodehelpLecture[];
  weekSummaries: PlaylistWeekSummary[];
  scheduledMinutesTotal: number;
  backlogMinutesTotal: number;
}

function roundUpTo5(mins: number): number {
  return Math.max(15, Math.ceil(mins / 5) * 5);
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function formatHalfTimestamp(totalMin: number): string {
  const halfSec = Math.round((totalMin * 60) / 2);
  const h = Math.floor(halfSec / 3600);
  const m = Math.floor((halfSec % 3600) / 60);
  const s = halfSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildPlaylistItems(lectures: CodehelpLecture[]): {
  items: Array<Omit<ScheduledPlaylistTask, 'weekId' | 'order'>>;
  lectureClusterRanges: Array<{ first: number; last: number }>;
} {
  // Hard START_LECTURE guard: never create tasks for Intro or Lectures 0..11
  const sorted = [...lectures]
    .filter((l) => l.lectureNo >= START_LECTURE)
    .sort((a, b) => a.lectureNo - b.lectureNo);

  const items: Array<Omit<ScheduledPlaylistTask, 'weekId' | 'order'>> = [];
  const lectureClusterRanges: Array<{ first: number; last: number }> = [];

  let clusterLectures: CodehelpLecture[] = [];

  const flushCluster = () => {
    if (clusterLectures.length < 3) {
      clusterLectures = [];
      return;
    }
    const first = clusterLectures[0].lectureNo;
    const last = clusterLectures[clusterLectures.length - 1].lectureNo;
    const lastLec = clusterLectures[clusterLectures.length - 1];
    const track: TaskTrack = lastLec.track;
    const topicLabel = lastLec.topicTag;
    const a2zSection = lastLec.a2zSection;
    const sectionName = a2zSection ? A2Z_SECTION_LABELS[a2zSection] : undefined;

    const title =
      track === 'java'
        ? `Java practice: write 5 programs on ${topicLabel}`
        : sectionName
          ? `Practice: ${topicLabel} - solve 5 problems (A2Z: ${sectionName})`
          : `Practice: ${topicLabel} - solve 5 problems`;

    items.push({
      id: `lec-prac-${pad3(first)}-${pad3(last)}`,
      title,
      type: 'practice',
      estMinutes: track === 'java' ? 45 : 60,
      track,
      source: 'codehelp-java',
      ...(a2zSection ? { a2zSection } : {}),
      ...(lastLec.quizTopic ? { quizTopic: lastLec.quizTopic } : {}),
      defaultNotes: `Practice cluster covering Lectures ${first}–${last} (${topicLabel}).`,
    });
    lectureClusterRanges.push({ first, last });
    clusterLectures = [];
  };

  for (const lec of sorted) {
    const baseMin = lec.durationMin ?? 20;
    const totalEst = roundUpTo5(baseMin * 1.4);
    const url = getCodehelpLectureUrl(lec);
    const durText = lec.estimated ? 'est. ~20m' : lec.durationLabel;

    if (baseMin > 90) {
      const partEst = roundUpTo5(totalEst / 2);
      const splitTs = formatHalfTimestamp(baseMin);
      items.push({
        id: `lec-${pad3(lec.lectureNo)}-p1`,
        title: `Lecture ${lec.lectureNo}: ${lec.title} (${durText}) — Part 1/2`,
        type: 'study',
        estMinutes: partEst,
        track: lec.track,
        resourceLink: url,
        lectureNo: lec.lectureNo,
        durationMin: baseMin,
        source: 'codehelp-java',
        ...(lec.a2zSection ? { a2zSection: lec.a2zSection } : {}),
        ...(lec.quizTopic ? { quizTopic: lec.quizTopic } : {}),
        defaultNotes: `Part 1/2: 0:00 → ${splitTs}`,
      });
      items.push({
        id: `lec-${pad3(lec.lectureNo)}-p2`,
        title: `Lecture ${lec.lectureNo}: ${lec.title} (${durText}) — Part 2/2`,
        type: 'study',
        estMinutes: partEst,
        track: lec.track,
        resourceLink: url,
        lectureNo: lec.lectureNo,
        durationMin: baseMin,
        source: 'codehelp-java',
        ...(lec.a2zSection ? { a2zSection: lec.a2zSection } : {}),
        ...(lec.quizTopic ? { quizTopic: lec.quizTopic } : {}),
        defaultNotes: `Part 2/2: ${splitTs} → ${lec.durationLabel}`,
      });
    } else {
      items.push({
        id: `lec-${pad3(lec.lectureNo)}`,
        title: `Lecture ${lec.lectureNo}: ${lec.title} (${durText})`,
        type: 'study',
        estMinutes: totalEst,
        track: lec.track,
        resourceLink: url,
        lectureNo: lec.lectureNo,
        durationMin: baseMin,
        source: 'codehelp-java',
        ...(lec.a2zSection ? { a2zSection: lec.a2zSection } : {}),
        ...(lec.quizTopic ? { quizTopic: lec.quizTopic } : {}),
        ...(lec.estimated
          ? { defaultNotes: 'Duration missing in playlist snapshot — estimated at 20m.' }
          : {}),
      });
    }

    if (
      clusterLectures.length > 0 &&
      clusterLectures[clusterLectures.length - 1].track !== lec.track
    ) {
      flushCluster();
    }
    clusterLectures.push(lec);
    if (clusterLectures.length === 4) {
      flushCluster();
    }
  }
  flushCluster();

  return { items, lectureClusterRanges };
}

export function scheduleCodehelpPlaylist(options?: {
  lectures?: CodehelpLecture[];
  weeklyBudgets?: Record<string, number>;
  minWeeklyMinutes?: number;
  existingMaxOrderByWeek?: Record<string, number>;
}): PlaylistScheduleResult {
  const lectures = (options?.lectures ?? CODEHELP_JAVA_PLAYLIST.lectures).filter(
    (l) => l.lectureNo >= START_LECTURE
  );
  const minWeekly = options?.minWeeklyMinutes ?? PLAYLIST_MIN_WEEKLY_MINUTES;
  const baseBudgets = options?.weeklyBudgets ?? REPLACED_WEEKLY_BUDGETS;
  const existingMaxOrder = options?.existingMaxOrderByWeek ?? {};

  const { items } = buildPlaylistItems(lectures);
  const scheduledTasks: ScheduledPlaylistTask[] = [];
  const weekSummaries: PlaylistWeekSummary[] = [];
  const scheduledLectureSet = new Set<number>();
  let itemCursor = 0;

  for (let weekIdx = 2; weekIdx <= 24; weekIdx += 1) {
    const weekId = `w${weekIdx}`;
    const budget = Math.max(baseBudgets[weekId] ?? 0, minWeekly);
    const weekItems: Array<Omit<ScheduledPlaylistTask, 'weekId' | 'order'>> = [];
    let used = 0;
    const weekLectureNos: number[] = [];
    const weekTaskIds: string[] = [];
    let nextOrder = (existingMaxOrder[weekId] ?? 0) + 1;

    // Reserve 45m for the weekly revise slot when budget permits lectures too
    const reserveRevise = budget >= 90 && itemCursor < items.length;
    const lectureCap = reserveRevise ? budget - WEEKLY_REVISION_MINUTES : budget;

    if (budget > 0) {
      while (itemCursor < items.length) {
        const candidate = items[itemCursor];
        if (used + candidate.estMinutes <= lectureCap + MAX_WEEKLY_BUDGET_OVERFLOW_MIN) {
          weekItems.push(candidate);
          used += candidate.estMinutes;
          if (typeof candidate.lectureNo === 'number') {
            scheduledLectureSet.add(candidate.lectureNo);
            if (!weekLectureNos.includes(candidate.lectureNo)) {
              weekLectureNos.push(candidate.lectureNo);
            }
          }
          itemCursor += 1;
        } else {
          break;
        }
      }
    }

    // Add one short weekly revision task when lectures were scheduled in this week
    if (weekItems.length > 0 && reserveRevise && used + WEEKLY_REVISION_MINUTES <= budget + MAX_WEEKLY_BUDGET_OVERFLOW_MIN) {
      const javaCount = weekItems.filter((t) => t.track === 'java').length;
      const dsaCount = weekItems.filter((t) => t.track === 'dsa').length;
      const dominantTrack: TaskTrack = dsaCount > javaCount ? 'dsa' : 'java';
      weekItems.push({
        id: `lec-rev-${weekId}`,
        title: "Revise: re-solve 3 problems from this week's lectures",
        type: 'revise',
        estMinutes: WEEKLY_REVISION_MINUTES,
        track: dominantTrack,
        source: 'codehelp-java',
        defaultNotes: 'Re-solve 3 tricky problems from this week without looking at solutions.',
      });
      used += WEEKLY_REVISION_MINUTES;
    }

    for (const item of weekItems) {
      scheduledTasks.push({
        ...item,
        weekId,
        order: nextOrder,
      });
      nextOrder += 1;
      weekTaskIds.push(item.id);
    }

    weekSummaries.push({
      weekId,
      budgetMin: budget,
      addedMin: used,
      lectureNos: weekLectureNos,
      taskIds: weekTaskIds,
    });
  }

  const sortedLectures = [...lectures].sort((a, b) => a.lectureNo - b.lectureNo);
  const backlog = sortedLectures.filter((l) => !scheduledLectureSet.has(l.lectureNo));
  const scheduledMinutesTotal = scheduledTasks.reduce((s, t) => s + t.estMinutes, 0);
  const backlogMinutesTotal = backlog.reduce(
    (s, l) => s + roundUpTo5((l.durationMin ?? 20) * 1.4),
    0
  );

  return {
    tasks: scheduledTasks,
    backlog,
    weekSummaries,
    scheduledMinutesTotal,
    backlogMinutesTotal,
  };
}
