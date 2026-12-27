// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-KIOZBH3S2M
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/python-basics');
const PRE_SNAPSHOT = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/pre-py1-roadmap-snapshot.json'), 'utf8')
) as {
  SEED_WEEKS: Array<{
    id: string;
    index: number;
    month: number;
    title: string;
    theme: string;
  }>;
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

async function installPy1MockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__py1MockAuth) {
    return window.__py1MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__py1SeedStore) { window.__py1SeedStore(); return; }`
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
      /export\s+async\s+function\s+addPythonBasics\s*\([^)]*\)\s*\{/,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__py1MockAddPython) return window.__py1MockAddPython(uid, options);`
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
          `${m}\n  if (typeof window !== 'undefined' && window.__py1MockToggleTask) return window.__py1MockToggleTask(uid, taskId, done);`
      )
      .replace(
        /export\s+async\s+function\s+updateUserSettings\s*\([^)]*\)\s*\{/,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__py1MockAuth) return;`
      );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  const startDate = '2026-12-07';
  const buildWeeks = PRE_SNAPSHOT.SEED_WEEKS.map((w) => {
    const s = new Date(`${startDate}T00:00:00`);
    s.setDate(s.getDate() + (w.index - 1) * 7);
    const e = new Date(s);
    e.setDate(e.getDate() + 6);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    return {
      ...w,
      startDate: fmt(s),
      endDate: fmt(e),
      status: w.index === 2 ? 'Late' : w.index === 1 ? 'Done' : 'Upcoming',
      reflection: '',
    };
  });

  const buildTasks = PRE_SNAPSHOT.SEED_TASKS.map((t) => ({
    ...t,
    done: t.weekId === 'w1' || t.id === 'w2-t1',
    completedAt: t.weekId === 'w1' ? '2026-12-13T10:00:00.000Z' : t.id === 'w2-t1' ? '2026-12-25T10:00:00.000Z' : null,
    notes: t.id === 'w2-t1' ? 'Saved note' : '',
    timeSpentMin: t.id === 'w2-t1' ? 45 : 0,
    resourceLink: '',
  }));

  await page.addInitScript(
    ({ weeksSeed, tasksSeed, start }) => {
      const w = window as unknown as Record<string, unknown>;
      const KEY = '__py1_mock_state_v1__';
      const loadState = () => {
        try {
          const raw = window.sessionStorage.getItem(KEY);
          if (raw) return JSON.parse(raw) as { roadmapVersion: number; weeks: unknown[]; tasks: unknown[] };
        } catch {
          // ignore
        }
        return { roadmapVersion: 3, weeks: weeksSeed, tasks: tasksSeed };
      };
      const saveState = (s: { roadmapVersion: number; weeks: unknown[]; tasks: unknown[] }) => {
        try {
          window.sessionStorage.setItem(KEY, JSON.stringify(s));
        } catch {
          // ignore
        }
      };

      const persisted = loadState();
      const state = {
        roadmapVersion: persisted.roadmapVersion,
        weeks: persisted.weeks,
        tasks: persisted.tasks,
        seeded: false,
      };
      w.__py1State = state;

      w.__py1MockAuth = () => ({
        user: {
          uid: 'py1-test-user',
          email: 'py1@example.com',
          displayName: 'Aditya',
          photoURL: null,
          emailVerified: true,
        },
        profile: {
          displayName: 'Aditya',
          email: 'py1@example.com',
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

      w.__py1SeedStore = async () => {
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

      w.__py1MockAddPython = async () => {
        const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
        const { runPythonBasicsMigrationWithAdapter } = await import(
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
          async commitBatch(ops: Array<{ kind: string; id: string; data: Record<string, unknown> }>) {
            for (const op of ops) {
              if (op.kind === 'setTask' && !taskMap.has(op.id)) {
                taskMap.set(op.id, { id: op.id, ...op.data });
              }
            }
          },
          async writeJournal() {},
          async setUserRoadmapVersion(v: number) {
            state.roadmapVersion = v;
          },
        };
        const res = await runPythonBasicsMigrationWithAdapter(start, adapter, {
          todayKey: '2026-12-26',
        });
        state.tasks = Array.from(taskMap.values());
        saveState({ roadmapVersion: state.roadmapVersion, weeks: state.weeks, tasks: state.tasks });
        useRoadmapStore.setState({ tasks: state.tasks });
        return res;
      };

      w.__py1MockToggleTask = async (_uid: string, taskId: string, done: boolean) => {
        state.tasks = (state.tasks as Array<{ id: string }>).map((t) =>
          t.id === taskId
            ? { ...t, done, completedAt: done ? new Date().toISOString() : null }
            : t
        );
        saveState({ roadmapVersion: state.roadmapVersion, weeks: state.weeks, tasks: state.tasks });
      };
    },
    { weeksSeed: buildWeeks, tasksSeed: buildTasks, start: startDate }
  );
}

test.describe('Task PY1 — Additive Python Basics Migration & Week 2–4 UI Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('desktop 1440x900: v3 -> v4 modal, backup, migrate, W2-W4 Python chip & filter, W5 unchanged', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installPy1MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Roadmap update: Python basics added from Week 2')).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByTestId('py1-week2-deadline-note')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-py1-modal.png') });

    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('migration-backup-btn').click();
    await downloadPromise;
    await expect(page.getByText('JSON backup saved locally!')).toBeVisible();

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Python added from Week 2').first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByTestId('whats-new-v2-banner')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-py1-whats-new.png') });

    // Week 2: Python chip, filter, counter, tick, no overflow
    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Python 0/4')).toBeVisible({ timeout: 15000 });
    const pyFilterBtn = page.getByRole('button', { name: 'Python', exact: true });
    await expect(pyFilterBtn).toBeVisible();
    await pyFilterBtn.click();
    await expect(page.getByText(/install Python 3 \+ VS Code/i)).toBeVisible();
    await expect(page.getByText(/Java: learn methods/i)).toHaveCount(0);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week2-python.png') });

    // Tick first Python task via its visible label (sr-only checkbox pattern) and verify counter updates to 1/4
    await page.locator('[data-testid="week-task-row-w2-py-01"] label').first().click();
    await expect(page.getByText('Python 1/4')).toBeVisible({ timeout: 10000 });

    const w2Overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(w2Overflow).toBe(false);

    // Week 3 & Week 4
    await page.goto('/week/3', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Python 0/4')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week3-python.png') });

    await page.goto('/week/4', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Python 0/4')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week4-python.png') });

    // Week 5 unchanged (existing Python tasks untouched)
    await page.goto('/week/5', { waitUntil: 'domcontentloaded' });
    await expect(
      page.getByText(/Python: learn syntax, lists, tuples, dicts, sets & comprehensions/i)
    ).toBeVisible({ timeout: 15000 });
  });

  test('mobile 390x844: v3 -> v4 modal, Week 2 Python chips & zero horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installPy1MockRoutes(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Roadmap update: Python basics added from Week 2')).toBeVisible({
      timeout: 20000,
    });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-py1-modal.png') });

    await page.getByTestId('migration-confirm-btn').click();
    await expect(page.getByText('Python added from Week 2').first()).toBeVisible({
      timeout: 15000,
    });

    await page.goto('/week/2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Python 0/4')).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Python', exact: true }).click();
    await expect(page.getByText(/install Python 3 \+ VS Code/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-week2-python.png') });

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(mobileOverflow).toBe(false);
  });
});
