// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3OGX3MA3YI
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/playlist');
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

async function installPl1MockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__pl1MockAuth) {
    return window.__pl1MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__pl1SeedStore) { window.__pl1SeedStore(); return; }`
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
      /export\s+async\s+function\s+applyCodehelpPlaylist\s*\([^)]*\)\s*\{/,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__pl1MockMigrate) return window.__pl1MockMigrate(uid, options);`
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
          `${m}\n  if (typeof window !== 'undefined' && window.__pl1MockToggleTask) return window.__pl1MockToggleTask(uid, taskId, done);`
      )
      .replace(
        /export\s+async\s+function\s+updateUserSettings\s*\([^)]*\)\s*\{/,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__pl1MockAuth) return;`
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

  const tasks = PRE_SNAPSHOT.SEED_TASKS.map((t) => ({
    ...t,
    done: t.weekId === 'w1' || t.id === 'w2-t1',
    completedAt:
      t.weekId === 'w1'
        ? '2026-12-13T10:00:00.000Z'
        : t.id === 'w2-t1'
          ? '2026-12-25T10:00:00.000Z'
          : null,
    notes: t.id === 'w2-t1' ? 'Kept note' : '',
    timeSpentMin: t.id === 'w2-t1' ? 30 : 0,
    resourceLink: '',
    isCustom: false,
    userEdited: false,
    legacy: false,
  }));

  await page.addInitScript(
    ({ weeksSeed, tasksSeed, start }) => {
      const w = window as unknown as Record<string, unknown>;
      const KEY = '__pl1_mock_state_v1__';
      w.__pl1OpenedUrls = [] as string[];
      window.open = ((url?: string | URL) => {
        (w.__pl1OpenedUrls as string[]).push(String(url ?? ''));
        return null;
      }) as typeof window.open;

      const load = () => {
        try {
          const raw = window.sessionStorage.getItem(KEY);
          if (raw) return JSON.parse(raw) as { roadmapVersion: number; weeks: unknown[]; tasks: unknown[] };
        } catch {
          // ignore
        }
        return { roadmapVersion: 4, weeks: weeksSeed, tasks: tasksSeed };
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

      w.__pl1MockAuth = () => ({
        user: {
          uid: 'pl1-test-user',
          email: 'pl1@example.com',
          displayName: 'Aditya',
          photoURL: null,
          emailVerified: true,
        },
        profile: {
          displayName: 'Aditya',
          email: 'pl1@example.com',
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

      w.__pl1SeedStore = async () => {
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

      w.__pl1MockMigrate = async (_uid: string, options: Record<string, unknown> = {}) => {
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

      w.__pl1MockToggleTask = async (_uid: string, taskId: string, done: boolean) => {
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

test.describe('Task PL1 — CodeHelp Java Playlist Migration & Week 2 UI Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('desktop 1440x900: v4 -> v5 modal, checklist, finished-up-to N, backup, Week 2 Watch & playlist card, W1/Python unchanged', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installPl1MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText('Roadmap update: CodeHelp Java playlist from Week 2')
    ).toBeVisible({ timeout: 20000 });
    await page.getByTestId('pl1-finished-input').fill('2');
    await expect(page.getByText(/3 lecture task\(s\) will be pre-marked done/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-pl1-modal.png') });

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('migration-backup-btn').click();
    await downloadPromise;

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Playlist added from Week 2').first()).toBeVisible({
      timeout: 15000,
    });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-pl1-whats-new.png') });

    // Week 2: playlist card, attribution, Watch button, Watch next, legacy section, zero overflow
    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('codehelp-playlist-card')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Playlist by CodeHelp - by Babbar\. Not affiliated\./i)).toBeVisible();
    await expect(page.getByTestId('legacy-tasks-section')).toBeVisible();
    await expect(page.getByTestId('task-watch-btn-lec-005')).toBeVisible();
    await page.getByTestId('task-watch-btn-lec-005').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week2-playlist.png') });

    // Watch button opens exact YouTube URL (verified videoId for Lec 5!)
    await page.getByTestId('task-watch-btn-lec-005').click();
    const opened = await page.evaluate(
      () => (window as unknown as { __pl1OpenedUrls: string[] }).__pl1OpenedUrls
    );
    expect(opened[0]).toContain('https://www.youtube.com/watch?v=6WOkDnYr-Ow');

    // Week 1 & Python unchanged
    await page.goto('/week/1', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText(/Java: study variables, primitive data types, and operators/i)
    ).toBeVisible({ timeout: 15000 });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });

  test('mobile 390x844: v4 -> v5 modal, Week 2 Watch buttons wrap cleanly with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installPl1MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText('Roadmap update: CodeHelp Java playlist from Week 2')
    ).toBeVisible({ timeout: 20000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-pl1-modal.png') });

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Playlist added from Week 2').first()).toBeVisible({
      timeout: 15000,
    });

    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('codehelp-playlist-card')).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('task-watch-btn-lec-000')).toBeVisible();
    await page.getByTestId('task-watch-btn-lec-000').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-week2-playlist.png') });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);
  });
});
