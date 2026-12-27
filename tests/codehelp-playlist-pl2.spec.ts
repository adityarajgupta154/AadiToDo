// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-N5DUUAWDEE
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/playlist-v2');
const PRE_SNAPSHOT = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/pre-pl1-roadmap-snapshot.json'), 'utf8')
) as {
  SEED_WEEKS: Array<{ id: string; index: number; month: number; title: string; theme: string }>;
  SEED_TASKS: Array<{
    id: string;
    weekId: string;
    title: string;
    type: string;
    estMinutes: number;
    order: number;
    track: string;
  }>;
};

async function installPl2MockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__pl2MockAuth) {
    return window.__pl2MockAuth();
  }
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.route('**/src/hooks/useRoadmapData.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__pl2SeedStore) { window.__pl2SeedStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.route('**/src/lib/roadmapMigration.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+async\s+function\s+rebuildCodehelpPlaylist\s*\([^)]*\)\s*\{/,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__pl2MockMigrate) return window.__pl2MockMigrate(uid, options);`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body
      .replace(
        /export\s+async\s+function\s+toggleTaskDone\s*\([^)]*\)\s*\{/,
        (m) =>
          `${m}\n  if (typeof window !== 'undefined' && window.__pl2MockToggleTask) return window.__pl2MockToggleTask(uid, taskId, done);`
      )
      .replace(
        /export\s+async\s+function\s+updateUserSettings\s*\([^)]*\)\s*\{/,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__pl2MockAuth) return;`
      );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  const startDate = '2026-12-07';
  const weeks = PRE_SNAPSHOT.SEED_WEEKS.map((w) => {
    const s = new Date(`${startDate}T00:00:00`);
    s.setDate(s.getDate() + (w.index - 1) * 7);
    const e = new Date(s);
    e.setDate(e.getDate() + 6);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    return {
      ...w,
      startDate: fmt(s),
      endDate: fmt(e),
      status: w.index === 1 ? 'Done' : w.index === 2 ? 'Late' : 'Upcoming',
      reflection: '',
    };
  });

  // Simulate PL1 v5 state with undone Lecture 0..5 tasks + old DSA tasks
  const tasks = [
    ...PRE_SNAPSHOT.SEED_TASKS.map((t) => ({
      ...t,
      done: t.weekId === 'w1' || t.id === 'w2-t1',
      completedAt:
        t.weekId === 'w1'
          ? '2026-12-13T10:00:00.000Z'
          : t.id === 'w2-t1'
            ? '2026-12-25T10:00:00.000Z'
            : null,
      notes: t.id === 'w2-t1' ? 'Keep W2 note' : '',
      timeSpentMin: t.id === 'w2-t1' ? 30 : 0,
      resourceLink: '',
      isCustom: false,
      userEdited: false,
      legacy: false,
    })),
    {
      id: 'lec-000',
      weekId: 'w2',
      title: 'Lecture 0: Intro (9:09)',
      type: 'study',
      estMinutes: 15,
      order: 20,
      done: false,
      completedAt: null,
      notes: '',
      timeSpentMin: 0,
      resourceLink: 'https://www.youtube.com/watch?v=X2NVOSNBbxU',
      track: 'java',
      lectureNo: 0,
      source: 'codehelp-java',
      isCustom: false,
      userEdited: false,
      legacy: false,
    },
    {
      id: 'lec-005',
      weekId: 'w2',
      title: 'Lecture 5: VARIABLES in Java (15:17)',
      type: 'study',
      estMinutes: 25,
      order: 21,
      done: false,
      completedAt: null,
      notes: '',
      timeSpentMin: 0,
      resourceLink: 'https://www.youtube.com/watch?v=6WOkDnYr-Ow',
      track: 'java',
      lectureNo: 5,
      source: 'codehelp-java',
      isCustom: false,
      userEdited: false,
      legacy: false,
    },
  ];

  await page.addInitScript(
    ({ weeksSeed, tasksSeed, start }) => {
      const w = window as unknown as Record<string, unknown>;
      const KEY = '__pl2_mock_state_v1__';
      w.__pl2OpenedUrls = [] as string[];
      window.open = ((url?: string | URL) => {
        (w.__pl2OpenedUrls as string[]).push(String(url ?? ''));
        return null;
      }) as typeof window.open;

      const load = () => {
        try {
          const raw = window.sessionStorage.getItem(KEY);
          if (raw) return JSON.parse(raw) as { roadmapVersion: number; weeks: unknown[]; tasks: unknown[] };
        } catch {
          // ignore
        }
        return { roadmapVersion: 5, weeks: weeksSeed, tasks: tasksSeed };
      };
      const save = (s: { roadmapVersion: number; weeks: unknown[]; tasks: unknown[] }) => {
        try {
          window.sessionStorage.setItem(KEY, JSON.stringify(s));
        } catch {
          // ignore
        }
      };

      const persisted = load();
      const state = {
        roadmapVersion: persisted.roadmapVersion,
        weeks: persisted.weeks,
        tasks: persisted.tasks,
        seeded: false,
      };

      w.__pl2MockAuth = () => ({
        user: {
          uid: 'pl2-test-user',
          email: 'pl2@example.com',
          displayName: 'Aditya',
          photoURL: null,
          emailVerified: true,
        },
        profile: {
          displayName: 'Aditya',
          email: 'pl2@example.com',
          startDate: start,
          dailyTargetHours: 3.5,
          theme: 'light',
          showDailyBriefing: false,
          roadmapVersion: state.roadmapVersion,
        },
        loading: false,
        authorized: true,
        authError: null,
        signIn: async () => {},
        signInWithEmail: async () => {},
        signOut: async () => {},
      });

      w.__pl2SeedStore = async () => {
        if (state.seeded) return;
        state.seeded = true;
        const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
        useRoadmapStore.setState({
          weeks: state.weeks,
          tasks: state.tasks,
          leetcode: [],
          projects: [],
          logs: [],
          resources: [],
          badges: [],
          loading: false,
          error: null,
        });
      };

      w.__pl2MockMigrate = async (_uid: string, options: Record<string, unknown> = {}) => {
        const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
        const { runCodehelpPlaylistMigrationWithAdapter } = await import(
          '/src/lib/roadmapMigration.ts'
        );
        const taskMap = new Map(
          (state.tasks as Array<{ id: string }>).map((t) => [t.id, { ...t }])
        );
        const adapter = {
          async readState() {
            return {
              previousVersion: state.roadmapVersion,
              existingWeeks: state.weeks,
              existingTasks: Array.from(taskMap.values()),
              existingJournal: null,
            };
          },
          async commitBatch(ops: Array<Record<string, unknown>>) {
            for (const op of ops) {
              const id = String(op.id);
              if (op.kind === 'setTask' && !taskMap.has(id)) {
                taskMap.set(id, { id, ...(op.data as Record<string, unknown>) });
              } else if (op.kind === 'updateTask') {
                const cur = taskMap.get(id);
                if (cur) taskMap.set(id, { ...cur, ...(op.patch as Record<string, unknown>) });
              } else if (op.kind === 'deleteTask') {
                taskMap.delete(id);
              }
            }
          },
          async writeJournal() {},
          async setUserRoadmapVersion(v: number) {
            state.roadmapVersion = v;
          },
        };
        const res = await runCodehelpPlaylistMigrationWithAdapter(adapter, options);
        state.tasks = Array.from(taskMap.values());
        save({ roadmapVersion: state.roadmapVersion, weeks: state.weeks, tasks: state.tasks });
        useRoadmapStore.setState({ tasks: state.tasks });
        return res;
      };

      w.__pl2MockToggleTask = async (_uid: string, taskId: string, done: boolean) => {
        state.tasks = (state.tasks as Array<{ id: string }>).map((t) =>
          t.id === taskId
            ? { ...t, done, completedAt: done ? new Date().toISOString() : null }
            : t
        );
        save({ roadmapVersion: state.roadmapVersion, weeks: state.weeks, tasks: state.tasks });
      };
    },
    { weeksSeed: weeks, tasksSeed: tasks, start: startDate }
  );
}

test.describe('Task PL2 — Starts at Lecture 12, Replaces ALL Old W2–W24 Java/DSA Tasks', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('desktop 1440x900: v5 -> v6 modal (default N=11), W2 starts at Lec 12, zero Lec 0-11 / old DSA tasks, Watch URL, /129 card', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installPl2MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText('Roadmap update: playlist starts from Lecture 12 (Week 2)')
    ).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('pl1-finished-input')).toHaveValue('11');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-pl2-modal.png') });

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('migration-backup-btn').click();
    await downloadPromise;

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Playlist updated: starts from Lecture 12').first()).toBeVisible({
      timeout: 15000,
    });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-pl2-whats-new.png') });

    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('codehelp-playlist-card')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/0\/129 total watched/)).toBeVisible();
    await expect(page.getByText(/Lecture 12: Methods in Java/i)).toBeVisible();
    await expect(page.getByText(/DSA: solve 8 easy array problems/i)).toHaveCount(0);
    await expect(page.getByText(/Lecture 0:/i)).toHaveCount(0);
    await expect(page.getByText(/Lecture 5:/i)).toHaveCount(0);
    await page.getByTestId('task-watch-btn-lec-012').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week2-lec12.png') });

    // Watch opens the verified playlist fallback URL
    await page.getByTestId('task-watch-btn-lec-012').click();
    const opened = await page.evaluate(
      () => (window as unknown as { __pl2OpenedUrls: string[] }).__pl2OpenedUrls
    );
    expect(opened[0]).toBe(
      'https://www.youtube.com/playlist?list=PLDzeHZWIZsTqNW1gvXXAicBgku9uPZeOC'
    );

    // Tick Lecture 12 -> 1/129 watched
    await page.locator('[data-testid="week-task-row-lec-012"] label').first().click();
    await expect(page.getByText(/1\/129 total watched/)).toBeVisible({ timeout: 10000 });

    // Week 1 unchanged
    await page.goto('/week/1', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText(/Java: study variables, primitive data types, and operators/i)
    ).toBeVisible({ timeout: 15000 });

    // Week 3: zero old "DSA: solve 8 string problems"
    await page.goto('/week/3', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('codehelp-playlist-card')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/DSA: solve 8 string problems/i)).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });

  test('mobile 390x844: v5 -> v6 modal, W2 Lec 12 rows wrap cleanly with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installPl2MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText('Roadmap update: playlist starts from Lecture 12 (Week 2)')
    ).toBeVisible({ timeout: 20000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-pl2-modal.png') });

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Playlist updated: starts from Lecture 12').first()).toBeVisible({
      timeout: 15000,
    });

    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('codehelp-playlist-card')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Lecture 12: Methods in Java/i)).toBeVisible();
    await page.getByTestId('task-watch-btn-lec-012').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-week2-lec12.png') });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
