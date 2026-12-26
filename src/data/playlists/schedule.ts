import type { SeedTask, TaskTrack } from '@/types';
import {
  CODEHELP_JAVA_PLAYLIST,
  getCodehelpLectureUrl,
  type CodehelpLecture,
} from './codehelpJava';

/**
 * Single knob to raise the minimum weekly lecture budget across W2–W24 later.
 * Default 0 = strictly match the total minutes of replaced tasks per week.
 */
export const PLAYLIST_MIN_WEEKLY_MINUTES = 0;

/** Max allowed minutes over a week's budget when packing a lecture sequentially. */
export const MAX_WEEKLY_BUDGET_OVERFLOW_MIN = 15;

/** Replaced-task minutes per week from the pre-PL1 v4 seed (W2–W8). */
export const REPLACED_WEEKLY_BUDGETS: Record<string, number> = {
  w2: 270, // w2-t1 (90) + w2-t2 (120) + w2-t5 (60)
  w3: 315, // w3-t1 (90) + w3-t2 (105) + w3-t3 (120)
  w4: 90,  // w4-t1 (90)
  w5: 90,  // w5-t1 (90)
  w6: 90,  // w6-t1 (90)
  w7: 90,  // w7-t1 (90)
  w8: 105, // w8-t1 (105)
};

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
  const sorted = [...lectures].sort((a, b) => a.lectureNo - b.lectureNo);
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

    // Group related lectures (skip intro Lecture 0 from practice cluster)
    if (lec.lectureNo > 0) {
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
  const lectures = options?.lectures ?? CODEHELP_JAVA_PLAYLIST.lectures;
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
    let used = 0;
    const weekLectureNos: number[] = [];
    const weekTaskIds: string[] = [];
    let nextOrder = (existingMaxOrder[weekId] ?? 0) + 1;

    if (budget > 0) {
      while (itemCursor < items.length) {
        const candidate = items[itemCursor];
        if (used + candidate.estMinutes <= budget + MAX_WEEKLY_BUDGET_OVERFLOW_MIN) {
          scheduledTasks.push({
            ...candidate,
            weekId,
            order: nextOrder,
          });
          nextOrder += 1;
          used += candidate.estMinutes;
          weekTaskIds.push(candidate.id);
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
