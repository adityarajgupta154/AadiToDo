// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-5QQVGRUAFZ

import fs from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteDoc,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const OWNER_UID = 'owner-uid-1';
const OWNER_EMAIL = 'adityarajguptacahs@gmail.com';
const FRIEND_UID = 'friend-uid-2';
const FRIEND_EMAIL = 'lex.abhijeet15@gmail.com';
const OTHER_UID = 'other-uid-3';
const OTHER_EMAIL = 'intruder@example.com';

const [emulatorHost = '127.0.0.1', emulatorPortStr = '8080'] = (
  process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
).split(':');

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'aaditodo-rules-test',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
      host: emulatorHost,
      port: Number(emulatorPortStr),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv?.cleanup();
});

function ownerDb() {
  return testEnv.authenticatedContext(OWNER_UID, { email: OWNER_EMAIL }).firestore();
}

function friendDb() {
  return testEnv.authenticatedContext(FRIEND_UID, { email: FRIEND_EMAIL }).firestore();
}

function unauthDb() {
  return testEnv.unauthenticatedContext().firestore();
}

function nonOwnerDb(uid = OTHER_UID, email = OTHER_EMAIL) {
  return testEnv.authenticatedContext(uid, { email }).firestore();
}

const VALID_USER = {
  displayName: 'Builder',
  email: OWNER_EMAIL,
  startDate: '2026-01-01',
  dailyTargetHours: 3.5,
  theme: 'light',
  roadmapVersion: 2,
  showDailyBriefing: true,
};

const VALID_WEEK = {
  index: 1,
  month: 1,
  title: 'Python & Fast Foundations',
  theme: 'Core Python',
  startDate: '2026-01-01',
  endDate: '2026-01-07',
  status: 'In Progress',
  reflection: '',
};

const VALID_TASK = {
  weekId: 'w1',
  title: 'Finish FastAPI tutorial',
  type: 'study',
  estMinutes: 60,
  order: 1,
  done: false,
  completedAt: null,
  notes: '',
  timeSpentMin: 0,
  resourceLink: 'https://fastapi.tiangolo.com/',
  track: 'python',
  legacy: false,
  isCustom: false,
  userEdited: false,
};

const VALID_LEETCODE = {
  title: 'Two Sum',
  link: 'https://leetcode.com/problems/two-sum/',
  number: 1,
  difficulty: 'Easy',
  topicTags: ['Array', 'Hash Table'],
  status: 'Solved',
  attempts: 1,
  timeTakenMin: 15,
  approachNotes: 'Use a hash map for O(n) lookup.',
  complexity: 'O(n) time / O(n) space',
  weekId: 'w1',
  solvedAt: '2026-01-02',
};

const VALID_PROJECT = {
  name: 'RAG Assistant',
  description: 'Document Q&A app',
  techUsed: ['Python', 'FastAPI'],
  githubLink: 'https://github.com/example/rag',
  liveLink: '',
  status: 'Not Started',
  milestones: [{ id: 'm1', title: 'Set up ingestion', done: false }],
  month: 3,
};

const VALID_LOG = {
  hoursStudied: 3.5,
  plannedHours: 4,
  focusArea: 'Python + DSA',
  topicsDone: ['Arrays'],
  mood: 'Focused',
  note: 'Completed 2 problems cleanly.',
};

const VALID_RESOURCE = {
  category: 'AI',
  title: 'FastAPI Docs',
  url: 'https://fastapi.tiangolo.com/',
};

const VALID_META = {
  status: 'in_progress',
  totalDocs: 10,
  writtenDocs: 4,
  deletedDocs: 0,
  backupVersion: 1,
  exportedAt: '2026-01-02T00:00:00.000Z',
  startedAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  errorMessage: null,
};

const VALID_QUIZ_ATTEMPT = {
  id: 'qa1',
  language: 'java',
  topicId: 'java-loops',
  topicName: 'Loops (for/while/do-while)',
  difficulty: 'mixed',
  startedAt: '2026-01-02T09:55:00.000Z',
  finishedAt: '2026-01-02T10:00:00.000Z',
  score: 4,
  total: 5,
  questionIds: ['j-loop-1', 'j-loop-2', 'j-loop-3', 'j-loop-4', 'j-loop-5'],
  answers: [1, 0, 2, 1, 3],
  xpEarned: 20,
  durationSec: 180,
  weekId: 'w1',
  source: 'bank',
  countedForStreak: true,
};

const VALID_QUIZ_STATS = {
  topicId: 'java-loops',
  language: 'java',
  topicName: 'Loops (for/while/do-while)',
  bestScore: 4,
  lastScore: 4,
  attempts: 1,
  masteryLevel: 'mastered',
  recentQuestionIds: ['j-loop-1', 'j-loop-2', 'j-loop-3', 'j-loop-4', 'j-loop-5'],
  wrongQuestionIds: ['j-loop-5'],
  revisitNextAt: '2026-01-03',
  revisitIntervalDays: 1,
  lastAttemptAt: '2026-01-02T10:00:00.000Z',
};

const VALID_MIGRATION_META = {
  status: 'in_progress',
  targetVersion: 2,
  previousVersion: 1,
  totalOps: 42,
  appliedOps: 20,
  addedCount: 28,
  updatedCount: 12,
  deletedCount: 2,
  legacyCount: 0,
  startedAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  errorMessage: null,
};

const VALID_QUIZ_CACHE = {
  cacheKey: 'javascript__streams-api__mixed__abc12345',
  language: 'javascript',
  topic: 'Streams API',
  normalizedTopic: 'streams api',
  difficulty: 'mixed',
  questions: [
    {
      id: 'ai-q1',
      question: 'Which method creates a ReadableStream?',
      options: ['new ReadableStream()', 'Stream.open()', 'fs.read()', 'Array.stream()'],
      correctIndex: 0,
      explanation: 'ReadableStream constructor builds a web stream.',
      difficulty: 'easy',
    },
  ],
  dsaTopics: ['Queue'],
  modelUsed: 'gemini-3.5-flash-lite',
  createdAt: '2026-01-02T10:00:00.000Z',
  expiresAt: '2026-01-16T10:00:00.000Z',
};

const VALID_QUIZ_REPORT = {
  id: 'rep-1',
  questionHash: '1234abcd5678ef00',
  language: 'javascript',
  topicName: 'Streams API',
  questionText: 'Which method creates a ReadableStream?',
  reason: 'Wrong answer',
  details: 'Option 1 phrasing looks unclear.',
  createdAt: '2026-01-02T10:05:00.000Z',
};

describe('firestore.rules security & schema checks', () => {
  it('allows the owner to read and write their own user doc and every app subcollection', async () => {
    const db = ownerDb();

    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID), { ...VALID_USER, createdAt: serverTimestamp() }));
    await assertSucceeds(getDoc(doc(db, 'users', OWNER_UID)));
    await assertSucceeds(updateDoc(doc(db, 'users', OWNER_UID), { dailyTargetHours: 4 }));

    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'weeks', 'w1'), VALID_WEEK));
    await assertSucceeds(updateDoc(doc(db, 'users', OWNER_UID, 'weeks', 'w1'), { status: 'Done' }));

    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1'), VALID_TASK));
    await assertSucceeds(updateDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1'), { done: true, completedAt: serverTimestamp() }));

    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'leetcode', 'q1'), { ...VALID_LEETCODE, createdAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'users', OWNER_UID, 'leetcode', 'q1'), { status: 'Revisit' }));

    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'projects', 'p1'), VALID_PROJECT));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'logs', '2026-01-02'), VALID_LOG));
    // Partial plannedHours merge write on a fresh day doc must also succeed
    await assertSucceeds(
      setDoc(
        doc(db, 'users', OWNER_UID, 'logs', '2026-01-03'),
        { plannedHours: 3.5, focusArea: 'Systems' },
        { merge: true }
      )
    );
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'resources', 'r1'), VALID_RESOURCE));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'meta', 'import'), VALID_META));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'meta', 'migration'), VALID_MIGRATION_META));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'w1-js-01'), {
      ...VALID_TASK,
      track: 'js',
    }));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'lec-005'), {
      ...VALID_TASK,
      track: 'java',
      lectureNo: 5,
      durationMin: 16,
      source: 'codehelp-java',
      preCompleted: true,
      a2zSection: 'beginner-problems',
      quizTopic: 'java-variables',
    }));
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'settings', 'preferences'), {
        accentTheme: 'ocean-blue',
        mascotOutfit: 'cyber-visor',
        soundPackEnabled: true,
        soundPackVolume: 0.5,
        hapticsEnabled: true,
        quizCountsForStreak: true,
      })
    );
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'qa1'), VALID_QUIZ_ATTEMPT));
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'quizStats', 'java-loops'), VALID_QUIZ_STATS));
    await assertSucceeds(
      updateDoc(doc(db, 'users', OWNER_UID, 'quizStats', 'java-loops'), {
        bestScore: 5,
        masteryLevel: 'mastered',
        wrongQuestionIds: [],
        revisitNextAt: null,
        revisitIntervalDays: null,
      })
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'quests', '2026-01-02'), {
        dateKey: '2026-01-02',
        quests: [
          { id: 'q-tasks', title: 'Tick 3 tasks', kind: 'tasks', target: 3, progress: 1, xpReward: 45, completed: false },
        ],
        bonusChestClaimed: false,
        updatedAt: '2026-01-02T10:00:00.000Z',
      })
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'focusSessions', 'f1'), {
        taskId: 't1',
        taskTitle: 'Finish FastAPI tutorial',
        mode: '25/5',
        focusMinutes: 25,
        breakMinutes: 5,
        ambientSound: 'rain',
        completedAt: '2026-01-02T10:30:00.000Z',
        xpEarned: 50,
      })
    );
    await assertSucceeds(setDoc(doc(db, 'users', OWNER_UID, 'rewards', 'summary'), {
      bonusXp: 120,
      freezeTokens: 1,
      freezeWeekKey: '2026-W01',
      frozenDateKeys: ['2026-01-01'],
      unlockedOutfits: ['classic', 'cyber-visor'],
      lastCelebratedLevel: 2,
      updatedAt: '2026-01-02T10:30:00.000Z',
    })
    );
    await assertSucceeds(
      setDoc(
        doc(db, 'users', OWNER_UID, 'quizCache', VALID_QUIZ_CACHE.cacheKey),
        VALID_QUIZ_CACHE
      )
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'quizReports', VALID_QUIZ_REPORT.id), VALID_QUIZ_REPORT)
    );
    await assertSucceeds(getDoc(doc(db, 'users', OWNER_UID, 'meta', 'quizUsage')));

    // A2Z Progress & Settings (FieldPath with slash item IDs, undo via deleteField)
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'), {
        updatedAt: serverTimestamp(),
        items: {
          'arrays/faqs-medium/two-sum': {
            done: true,
            doneAt: serverTimestamp(),
            bookmarked: true,
            note: 'HashMap O(n) pass',
            attempts: 1,
          },
        },
      })
    );
    await assertSucceeds(
      updateDoc(
        doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'),
        new FieldPath('items', 'arrays/faqs-medium/3-sum', 'done'),
        true,
        new FieldPath('items', 'arrays/faqs-medium/3-sum', 'note'),
        'Sort + two pointers',
        new FieldPath('updatedAt'),
        serverTimestamp()
      )
    );
    await assertSucceeds(
      updateDoc(
        doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'),
        new FieldPath('items', 'arrays/faqs-medium/two-sum', 'done'),
        false,
        new FieldPath('items', 'arrays/faqs-medium/two-sum', 'doneAt'),
        deleteField()
      )
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zProgress', 'beginner-problems'), {
        updatedAt: serverTimestamp(),
        items: {
          'beginner-problems/patterns/pattern-1': { done: true, doneAt: '2026-12-15T10:00:00.000Z' },
          'beginner-problems/patterns/pattern-2': { done: true, doneAt: '2026-12-15T10:01:00.000Z' },
          'beginner-problems/patterns/pattern-3': { done: true, doneAt: '2026-12-15T10:02:00.000Z' },
          'beginner-problems/patterns/pattern-4': { done: true, doneAt: '2026-12-15T10:03:00.000Z' },
          'beginner-problems/patterns/pattern-5': { done: true, doneAt: '2026-12-15T10:04:00.000Z' },
        },
      })
    );
    await assertSucceeds(
      updateDoc(
        doc(db, 'users', OWNER_UID, 'a2zProgress', 'beginner-problems'),
        new FieldPath('updatedAt'),
        serverTimestamp(),
        new FieldPath('items', 'beginner-problems/patterns/pattern-6', 'done'),
        true,
        new FieldPath('items', 'beginner-problems/patterns/pattern-6', 'doneAt'),
        '2026-12-15T10:05:00.000Z'
      )
    );
    await assertSucceeds(
      updateDoc(
        doc(db, 'users', OWNER_UID, 'a2zProgress', 'beginner-problems'),
        new FieldPath('updatedAt'),
        serverTimestamp(),
        new FieldPath('items', 'beginner-problems/language-basics/learn-java', 'done'),
        true,
        new FieldPath('items', 'beginner-problems/language-basics/learn-java', 'doneAt'),
        '2026-12-15T10:06:00.000Z'
      )
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        startedAt: '2026-12-11',
        paceTargetPerWeek: 15,
        linkOverrides: {
          'arrays/faqs-medium/leaders-in-an-array': {
            leetcode: 'https://leetcode.com/problems/buildings-with-an-ocean-view/',
            tuf: 'https://takeuforward.org/practice/dsa/leaders-in-an-array',
          },
        },
        collapsedGroups: ['arrays/fundamentals'],
        lastOpenedItemId: 'arrays/faqs-medium/two-sum',
        autoLogMode: 'ask',
        syncFromTracker: true,
        weekMapOverrides: { w1: ['beginner-problems/language-basics'] },
        extraLinks: {
          'arrays/faqs-medium/two-sum': [
            {
              url: 'https://www.geeksforgeeks.org/problems/key-pair5616/1',
              platform: 'gfg',
              label: 'GFG alternative',
            },
          ],
        },
        includeExtrasInProgress: false,
        defaultCustomPlatform: 'gfg',
        defaultCustomDifficulty: 'Medium',
      })
    );

    // Task S5: a2zCustom positive CRUD
    await assertSucceeds(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zCustom', 'linked-list'), {
        updatedAt: '2026-12-25T10:00:00.000Z',
        groups: {
          'grp-1': { id: 'grp-1', name: 'Contest Practice', order: 1 },
        },
        items: {
          'cust-1': {
            id: 'cust-1',
            title: 'Reverse Nodes in K Group',
            url: 'https://www.geeksforgeeks.org/problems/reverse-a-linked-list-in-groups-of-given-size/1',
            platform: 'gfg',
            level: 'Hard',
            groupId: 'grp-1',
            sectionId: 'linked-list',
            status: 'solved',
            done: true,
            createdAt: '2026-12-25T10:00:00.000Z',
            updatedAt: '2026-12-25T10:00:00.000Z',
            attempts: 2,
            timeTakenMin: 35,
            tags: ['Linked List'],
            approach: 'Iterative pointer flip',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(1)',
            notes: 'Edge case: tail < k',
            bookmarked: true,
            order: 1,
          },
        },
      })
    );
    await assertSucceeds(
      updateDoc(doc(db, 'users', OWNER_UID, 'a2zCustom', 'linked-list'), {
        updatedAt: '2026-12-25T10:05:00.000Z',
        'items.cust-1.status': 'revisit',
        'items.cust-1.done': false,
      })
    );

    await assertSucceeds(deleteDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1')));
  });

  it('denies unauthenticated users from reading or writing', async () => {
    const db = unauthDb();
    await assertFails(getDoc(doc(db, 'users', OWNER_UID)));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID), VALID_USER));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1'), VALID_TASK));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'qa1'), VALID_QUIZ_ATTEMPT));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'quizStats', 'java-loops'), VALID_QUIZ_STATS));
  });

  it('denies authenticated non-owner users even on their own uid', async () => {
    const db = nonOwnerDb();
    await assertFails(setDoc(doc(db, 'users', OTHER_UID), VALID_USER));
    await assertFails(getDoc(doc(db, 'users', OWNER_UID)));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1'), VALID_TASK));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'qa1'), VALID_QUIZ_ATTEMPT));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'quizStats', 'java-loops'), VALID_QUIZ_STATS));
  });

  it('denies the owner writing to a different uid path or unknown subcollection', async () => {
    const db = ownerDb();
    await assertFails(setDoc(doc(db, 'users', OTHER_UID), VALID_USER));
    await assertFails(setDoc(doc(db, 'users', OTHER_UID, 'tasks', 't1'), VALID_TASK));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'secrets', 's1'), { token: 'abc' }));
    await assertFails(setDoc(doc(db, 'admin', 'settings'), { allowAll: true }));
  });

  it('rejects oversized or malformed payloads', async () => {
    const db = ownerDb();
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'projects', 'bad1'), {
        ...VALID_PROJECT,
        description: 'x'.repeat(5001),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'bad2'), {
        ...VALID_TASK,
        notes: 'n'.repeat(20001),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'leetcode', 'bad3'), {
        ...VALID_LEETCODE,
        topicTags: Array.from({ length: 201 }, (_, i) => `tag-${i}`),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'leetcode', 'bad4'), {
        ...VALID_LEETCODE,
        difficulty: 'Impossible',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'weeks', 'bad5'), {
        ...VALID_WEEK,
        index: 99,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'logs', '2026-01-05'), {
        ...VALID_LOG,
        hoursStudied: 40,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'resources', 'bad6'), {
        ...VALID_RESOURCE,
        injectedField: 'surprise',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quests', '2026-01-02'), {
        dateKey: '2026-01-02',
        quests: [],
        bonusChestClaimed: false,
        updatedAt: '2026-01-02T10:00:00.000Z',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'focusSessions', 'bad-focus'), {
        mode: 'turbo-invalid',
        focusMinutes: 999,
        breakMinutes: 5,
        ambientSound: 'rain',
        completedAt: '2026-01-02T10:30:00.000Z',
        xpEarned: 50,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'rewards', 'summary'), {
        bonusXp: -10,
        freezeTokens: 99,
        freezeWeekKey: '2026-W01',
        frozenDateKeys: [],
        updatedAt: '2026-01-02T10:30:00.000Z',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'bad-track'), {
        ...VALID_TASK,
        track: 'rust',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'bad-legacy'), {
        ...VALID_TASK,
        legacy: 'yes',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'bad-source'), {
        ...VALID_TASK,
        source: 'unknown-playlist',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'tasks', 'bad-lecture-no'), {
        ...VALID_TASK,
        lectureNo: -1,
      })
    );
    await assertFails(
      updateDoc(doc(db, 'users', OWNER_UID), {
        roadmapVersion: 999,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'meta', 'migration'), {
        ...VALID_MIGRATION_META,
        appliedOps: -1,
      })
    );
    await assertFails(
      setDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'meta', 'migration'), VALID_MIGRATION_META)
    );
    await assertFails(
      setDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'quizAttempts', 'qa1'), VALID_QUIZ_ATTEMPT)
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'bad-qa-xp'), {
        ...VALID_QUIZ_ATTEMPT,
        id: 'bad-qa-xp',
        xpEarned: 99,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'bad-qa-lang'), {
        ...VALID_QUIZ_ATTEMPT,
        id: 'bad-qa-lang',
        language: 'python',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizAttempts', 'bad-qa-score'), {
        ...VALID_QUIZ_ATTEMPT,
        id: 'bad-qa-score',
        score: 7,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizStats', 'java-loops'), {
        ...VALID_QUIZ_STATS,
        topicId: 'mismatch-id',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'settings', 'preferences'), {
        quizCountsForStreak: 'yes',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'meta', 'quizUsage'), {
        dailyCount: 0,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizCache', VALID_QUIZ_CACHE.cacheKey), {
        ...VALID_QUIZ_CACHE,
        dsaTopics: Array.from({ length: 7 }, (_, i) => `Tag${i}`),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'quizReports', VALID_QUIZ_REPORT.id), {
        ...VALID_QUIZ_REPORT,
        reason: 'r'.repeat(125),
      })
    );
    await assertFails(
      setDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'quizCache', VALID_QUIZ_CACHE.cacheKey), VALID_QUIZ_CACHE)
    );

    // A2Z negative rules: non-owner denied, oversized note denied, bad URL host denied, unknown huge payload denied
    await assertFails(
      setDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'a2zProgress', 'arrays'), {
        updatedAt: '2026-12-11',
        items: {},
      })
    );
    await assertFails(
      getDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'a2zSettings', 'main'))
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        autoLogMode: 'invalid-mode',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'), {
        updatedAt: '2026-12-11',
        items: {
          'arrays/faqs-medium/two-sum': {
            done: true,
            note: 'n'.repeat(2005),
          },
        },
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        linkOverrides: {
          'arrays/faqs-medium/two-sum': {
            leetcode: 'https://evil.example.com/phish',
          },
        },
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        linkOverrides: {
          'arrays/faqs-medium/two-sum': {
            tuf: 'http://takeuforward.org/practice/dsa/two-sum',
          },
        },
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'other-doc'), {
        paceTargetPerWeek: 10,
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        autoLogMode: 'invalid-mode',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'), {
        updatedAt: '2026-12-11',
        items: {},
        unexpectedGiantBlob: 'x'.repeat(5000),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        autoLogMode: 'invalid-mode',
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zProgress', 'arrays'), {
        updatedAt: '2026-12-11',
        items: Object.fromEntries(
          Array.from({ length: 101 }, (_, i) => [`item-${i}`, { done: false }])
        ),
      })
    );

    // Task S5: a2zCustom & extraLinks negative rules
    await assertFails(
      setDoc(doc(nonOwnerDb(), 'users', OWNER_UID, 'a2zCustom', 'arrays'), {
        updatedAt: '2026-12-25T00:00:00.000Z',
        items: {},
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zCustom', 'arrays'), {
        updatedAt: '2026-12-25T00:00:00.000Z',
        items: {
          bad1: {
            id: 'bad1',
            title: 'XSS test',
            url: 'javascript:alert(1)',
            platform: 'other',
            level: 'Easy',
            groupId: 'arrays__my-problems',
            sectionId: 'arrays',
            status: 'todo',
            done: false,
          },
        },
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zCustom', 'arrays'), {
        updatedAt: '2026-12-25T00:00:00.000Z',
        items: {
          bad2: {
            id: 'bad2',
            title: 'Bad platform',
            url: 'https://example.com/a',
            platform: 'not-a-platform',
            level: 'Easy',
            groupId: 'arrays__my-problems',
            sectionId: 'arrays',
            status: 'todo',
            done: false,
          },
        },
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zCustom', 'arrays'), {
        updatedAt: '2026-12-25T00:00:00.000Z',
        items: {},
        unexpectedGiantBlob: 'x'.repeat(200),
      })
    );
    await assertFails(
      setDoc(doc(db, 'users', OWNER_UID, 'a2zSettings', 'main'), {
        extraLinks: {
          'arrays/faqs-medium/two-sum': Array.from({ length: 6 }, (_, i) => ({
            url: `https://example.com/${i}`,
            platform: 'other',
          })),
        },
      })
    );
  });

  it('allows the second allowlisted account (lex.abhijeet15@gmail.com) isolated access to their own uid only', async () => {
    const db = friendDb();

    await assertSucceeds(
      setDoc(doc(db, 'users', FRIEND_UID), {
        ...VALID_USER,
        displayName: 'Abhijeet',
        email: FRIEND_EMAIL,
        createdAt: serverTimestamp(),
      })
    );
    await assertSucceeds(setDoc(doc(db, 'users', FRIEND_UID, 'weeks', 'w1'), VALID_WEEK));
    await assertSucceeds(setDoc(doc(db, 'users', FRIEND_UID, 'tasks', 't1'), VALID_TASK));
    await assertSucceeds(
      updateDoc(doc(db, 'users', FRIEND_UID, 'tasks', 't1'), { done: true, completedAt: serverTimestamp() })
    );

    // Must never read or write the primary owner's data
    await assertFails(getDoc(doc(db, 'users', OWNER_UID)));
    await assertFails(setDoc(doc(db, 'users', OWNER_UID, 'tasks', 't1'), VALID_TASK));
  });
});
