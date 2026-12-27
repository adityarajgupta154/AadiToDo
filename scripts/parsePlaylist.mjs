// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WGA2ZREJBK
import fs from 'node:fs';
import path from 'node:path';

export const PLAYLIST_INPUT = path.resolve(process.cwd(), 'docs/codehelp-playlist.txt');
export const PLAYLIST_OUTPUT = path.resolve(process.cwd(), 'src/data/playlists/codehelpJava.ts');

export function parseDurationMinutes(rawDuration) {
  const clean = (rawDuration ?? '').trim();
  if (!clean) return { durationMin: null, estimated: true, durationLabel: 'est. ~20m' };
  const parts = clean.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return { durationMin: null, estimated: true, durationLabel: 'est. ~20m' };
  }
  let totalSec = 0;
  if (parts.length === 3) {
    totalSec = parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    totalSec = parts[0] * 60 + parts[1];
  } else if (parts.length === 1) {
    totalSec = parts[0];
  } else {
    return { durationMin: null, estimated: true, durationLabel: 'est. ~20m' };
  }
  const durationMin = Math.max(1, Math.ceil(totalSec / 60));
  return { durationMin, estimated: false, durationLabel: clean };
}

export function classifyLecture(lectureNo, title) {
  const t = title.toLowerCase();
  const track = lectureNo <= 26 ? 'java' : 'dsa';

  let topicTag = track === 'java' ? 'Java Fundamentals' : 'DSA';
  let quizTopic = undefined;
  let a2zSection = undefined;

  if (lectureNo === 0) {
    topicTag = 'Series Intro';
  } else if (lectureNo <= 4) {
    topicTag = 'Java Basics & Setup';
  } else if (lectureNo === 5) {
    topicTag = 'Variables';
    quizTopic = 'java-variables';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 6) {
    topicTag = 'Data Types';
    quizTopic = 'java-variables';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 7) {
    topicTag = 'Operators';
    quizTopic = 'java-operators';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 8) {
    topicTag = 'Input/Output';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 9) {
    topicTag = 'Conditionals';
    quizTopic = 'java-conditionals';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 10) {
    topicTag = 'Loops';
    quizTopic = 'java-loops';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 11) {
    topicTag = 'Patterns';
    quizTopic = 'java-loops';
    a2zSection = 'beginner-problems';
  } else if (lectureNo === 12) {
    topicTag = 'Methods';
    quizTopic = 'java-methods';
  } else if (lectureNo === 13) {
    topicTag = 'Arrays';
    quizTopic = 'java-arrays';
    a2zSection = 'arrays';
  } else if (lectureNo === 14) {
    topicTag = 'Strings';
    quizTopic = 'java-strings';
    a2zSection = 'strings-basic-and-medium';
  } else if (lectureNo === 15) {
    topicTag = 'Basic Maths';
    a2zSection = 'maths';
  } else if (lectureNo === 16) {
    topicTag = 'OOP Intro';
    quizTopic = 'java-oop-basics';
  } else if (lectureNo === 17) {
    topicTag = 'Constructors';
    quizTopic = 'java-constructors';
  } else if (lectureNo === 18) {
    topicTag = 'Encapsulation';
    quizTopic = 'java-encapsulation';
  } else if (lectureNo === 19) {
    topicTag = 'Inheritance';
    quizTopic = 'java-inheritance';
  } else if (lectureNo === 20) {
    topicTag = 'Polymorphism';
    quizTopic = 'java-polymorphism';
  } else if (lectureNo === 21) {
    topicTag = 'Abstraction';
    quizTopic = 'java-interfaces';
  } else if (lectureNo === 22) {
    topicTag = 'Complexity';
    quizTopic = 'java-complexity';
    a2zSection = 'beginner-problems';
  } else if (lectureNo >= 23 && lectureNo <= 25) {
    topicTag = 'Collections';
    quizTopic = 'java-collections';
  } else if (lectureNo === 26) {
    topicTag = 'Bitwise';
    quizTopic = 'java-operators';
    a2zSection = 'bit-manipulation';
  } else if (lectureNo >= 27 && lectureNo <= 34) {
    topicTag = lectureNo >= 33 ? '2D Arrays' : 'Arrays';
    quizTopic = lectureNo >= 33 ? 'java-2d-arrays' : 'java-arrays';
    a2zSection = 'arrays';
  } else if (lectureNo === 35) {
    topicTag = 'Sorting';
    a2zSection = 'sorting';
  } else if (lectureNo >= 36 && lectureNo <= 50) {
    topicTag = 'Binary Search';
    a2zSection = 'binary-search';
  } else if (lectureNo >= 51 && lectureNo <= 53) {
    topicTag = 'Strings';
    quizTopic = 'java-strings';
    a2zSection = 'strings-basic-and-medium';
  } else if (lectureNo >= 54 && lectureNo <= 77) {
    topicTag = t.includes('backtrack') || lectureNo >= 71 ? 'Backtracking' : 'Recursion';
    quizTopic = 'java-recursion';
    a2zSection = lectureNo >= 75 ? 'sorting' : 'recursion';
  } else if (lectureNo >= 78 && lectureNo <= 104) {
    topicTag = 'Linked List';
    a2zSection = 'linked-list';
  } else if (lectureNo >= 105 && lectureNo <= 126) {
    topicTag = 'Stack';
    a2zSection = 'stack-queues';
  } else if (lectureNo >= 127 && lectureNo <= 138) {
    topicTag = 'Queue';
    a2zSection = 'stack-queues';
  } else if (lectureNo >= 139) {
    topicTag = 'Binary Trees';
    a2zSection = 'binary-trees';
  }

  return { track, topicTag, quizTopic, a2zSection };
}

export function buildLectureUrl(lecture, playlistId, options = {}) {
  const indexPatternVerified = options.indexPatternVerified ?? true;
  if (lecture.videoId && /^[A-Za-z0-9_-]{11}$/.test(lecture.videoId)) {
    return `https://www.youtube.com/watch?v=${lecture.videoId}&list=${playlistId}&index=${lecture.playlistIndex}`;
  }
  if (indexPatternVerified) {
    return `https://www.youtube.com/watch?list=${playlistId}&index=${lecture.playlistIndex}`;
  }
  return `https://www.youtube.com/playlist?list=${playlistId}`;
}

export function parsePlaylistText(rawText) {
  const lines = rawText.split(/\r?\n/);
  let playlistId = '';
  let title = '';
  let channel = '';
  let snapshotDate = '';
  let startLecture = 12;
  const lectures = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('PLAYLIST:')) {
      const val = trimmed.replace(/^PLAYLIST:\s*/, '');
      const idx = val.lastIndexOf(' by ');
      if (idx > 0) {
        title = val.slice(0, idx).trim();
        channel = val.slice(idx + 4).trim();
      } else {
        title = val;
      }
      continue;
    }
    if (trimmed.startsWith('PLAYLIST_ID:')) {
      playlistId = trimmed.replace(/^PLAYLIST_ID:\s*/, '').trim();
      continue;
    }
    if (trimmed.startsWith('START_LECTURE:')) {
      const parsedStart = Number(trimmed.replace(/^START_LECTURE:\s*/, '').trim());
      if (Number.isInteger(parsedStart) && parsedStart >= 0) {
        startLecture = parsedStart;
      }
      continue;
    }
    if (trimmed.startsWith('SNAPSHOT_DATE:')) {
      snapshotDate = trimmed.replace(/^SNAPSHOT_DATE:\s*/, '').replace(/\s*\(.*\)\s*$/, '').trim();
      continue;
    }
    if (
      trimmed.startsWith('PLAYLIST_URL:') ||
      trimmed.startsWith('ALREADY_STUDIED_EXCLUDE:') ||
      trimmed.startsWith('FORMAT:') ||
      trimmed.startsWith('NOTES:') ||
      trimmed.startsWith('-')
    ) {
      continue;
    }

    const cols = trimmed.split('|').map((c) => c.trim());
    if (cols.length < 5) continue;
    const playlistIndex = Number(cols[0]);
    const lectureNo = Number(cols[1]);
    if (!Number.isFinite(playlistIndex) || !Number.isFinite(lectureNo)) continue;
    // Binding START_LECTURE rule: exclude already-studied lectures completely
    if (lectureNo < startLecture) continue;

    const { durationMin, estimated, durationLabel } = parseDurationMinutes(cols[2]);
    const videoId = cols[3] && /^[A-Za-z0-9_-]{11}$/.test(cols[3]) ? cols[3] : undefined;
    const lectureTitle = cols.slice(4).join(' | ').trim();
    const { track, topicTag, quizTopic, a2zSection } = classifyLecture(lectureNo, lectureTitle);

    lectures.push({
      lectureNo,
      playlistIndex,
      durationMin,
      durationLabel,
      estimated,
      title: lectureTitle,
      ...(videoId ? { videoId } : {}),
      topicTag,
      track,
      ...(quizTopic ? { quizTopic } : {}),
      ...(a2zSection ? { a2zSection } : {}),
    });
  }

  // Sort strictly by lecture number for scheduling (handles 63/64, 96/97/98, 112/113)
  lectures.sort((a, b) => a.lectureNo - b.lectureNo);

  return {
    playlistId,
    playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    title: title || 'DSA Complete Series (Java)',
    channel: channel || 'CodeHelp - by Babbar',
    snapshotDate,
    startLecture,
    lectures,
  };
}

export function generatePlaylistModule(parsed, options = {}) {
  const indexPatternVerified = options.indexPatternVerified ?? true;
  const serialized = JSON.stringify(parsed.lectures, null, 2);
  return `import type { TaskTrack } from '@/types';

export interface CodehelpLecture {
  lectureNo: number;
  playlistIndex: number;
  durationMin: number | null;
  durationLabel: string;
  estimated: boolean;
  title: string;
  videoId?: string;
  topicTag: string;
  track: TaskTrack;
  quizTopic?: string;
  a2zSection?: string;
}

export interface CodehelpPlaylistData {
  playlistId: string;
  playlistUrl: string;
  title: string;
  channel: string;
  snapshotDate: string;
  startLecture: number;
  /** Whether youtube.com/watch?list=<id>&index=<n> resolves directly to the lecture. */
  indexPatternVerified: boolean;
  lectures: CodehelpLecture[];
}

export const START_LECTURE = ${JSON.stringify(parsed.startLecture)};
export const TOTAL_PLAYLIST_LECTURES = ${JSON.stringify(parsed.lectures.length)};
export const CODEHELP_PLAYLIST_ID = ${JSON.stringify(parsed.playlistId)};
export const CODEHELP_PLAYLIST_URL = ${JSON.stringify(parsed.playlistUrl)};
export const CODEHELP_ATTRIBUTION =
  'Playlist by CodeHelp - by Babbar. Not affiliated.';

export const CODEHELP_JAVA_PLAYLIST: CodehelpPlaylistData = {
  playlistId: ${JSON.stringify(parsed.playlistId)},
  playlistUrl: ${JSON.stringify(parsed.playlistUrl)},
  title: ${JSON.stringify(parsed.title)},
  channel: ${JSON.stringify(parsed.channel)},
  snapshotDate: ${JSON.stringify(parsed.snapshotDate)},
  startLecture: START_LECTURE,
  indexPatternVerified: ${JSON.stringify(indexPatternVerified)},
  lectures: ${serialized},
};

export function getCodehelpLectureUrl(lecture: CodehelpLecture): string {
  if (lecture.videoId && /^[A-Za-z0-9_-]{11}$/.test(lecture.videoId)) {
    return \`https://www.youtube.com/watch?v=\${lecture.videoId}&list=\${CODEHELP_PLAYLIST_ID}&index=\${lecture.playlistIndex}\`;
  }
  if (CODEHELP_JAVA_PLAYLIST.indexPatternVerified) {
    return \`https://www.youtube.com/watch?list=\${CODEHELP_PLAYLIST_ID}&index=\${lecture.playlistIndex}\`;
  }
  return CODEHELP_PLAYLIST_URL;
}

export function getCodehelpLectureByNo(lectureNo: number): CodehelpLecture | undefined {
  return CODEHELP_JAVA_PLAYLIST.lectures.find((l) => l.lectureNo === lectureNo);
}
`;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const indexFallbackFlag = process.argv.includes('--fallback-playlist-url');
  const raw = fs.readFileSync(PLAYLIST_INPUT, 'utf8');
  const parsed = parsePlaylistText(raw);
  const outDir = path.dirname(PLAYLIST_OUTPUT);
  fs.mkdirSync(outDir, { recursive: true });
  const moduleCode = generatePlaylistModule(parsed, {
    indexPatternVerified: !indexFallbackFlag,
  });
  fs.writeFileSync(PLAYLIST_OUTPUT, moduleCode, 'utf8');

  const knownDur = parsed.lectures.filter((l) => l.durationMin !== null);
  const totalMin = knownDur.reduce((s, l) => s + l.durationMin, 0);
  const missing = [];
  const minLec = parsed.lectures[0]?.lectureNo ?? parsed.startLecture;
  const maxLec = parsed.lectures[parsed.lectures.length - 1]?.lectureNo ?? 0;
  const set = new Set(parsed.lectures.map((l) => l.lectureNo));
  for (let i = minLec; i <= maxLec; i++) {
    if (!set.has(i)) missing.push(i);
  }
  console.log(
    `[parsePlaylist] Wrote ${parsed.lectures.length} lectures (${minLec}-${maxLec}, ${(totalMin / 60).toFixed(2)}h known, ${parsed.lectures.filter((l) => l.estimated).length} estimated, missing numbers: [${missing.join(', ')}], videoIds: ${parsed.lectures.filter((l) => l.videoId).length})`
  );
}
