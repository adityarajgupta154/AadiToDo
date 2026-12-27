// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RCVWVVKSEU
import fs from 'node:fs';
import { expect, test } from '@playwright/test';

async function installMockTransportRoutes(page: import('@playwright/test').Page) {
  await page.route('**/src/lib/roadmapMigration.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    const pattern = /export\s+async\s+function\s+migrateRoadmap\s*\([^)]*\)\s*\{/;
    if (!pattern.test(body)) {
      throw new Error('Could not locate migrateRoadmap function signature in transformed module.');
    }
    body = body.replace(
      pattern,
      (match) =>
        `${match}\n  if (typeof window !== 'undefined' && window.__j1MockMigrate) return window.__j1MockMigrate(uid, options);`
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
    const togglePattern = /export\s+async\s+function\s+toggleTaskDone\s*\([^)]*\)\s*\{/;
    const settingsPattern = /export\s+async\s+function\s+updateUserSettings\s*\([^)]*\)\s*\{/;
    const syncPattern = /function\s+subscribeSubcollection\s*\([^)]*\)\s*\{/;
    if (!togglePattern.test(body) || !settingsPattern.test(body) || !syncPattern.test(body)) {
      throw new Error('Could not locate expected functions in firestoreService.ts.');
    }
    body = body
      .replace(
        togglePattern,
        (match) =>
          `${match}\n  if (typeof window !== 'undefined' && window.__j1MockToggleTask) return window.__j1MockToggleTask(uid, taskId, done);`
      )
      .replace(
        settingsPattern,
        (match) =>
          `${match}\n  if (typeof window !== 'undefined' && window.__j1MockUpdateSettings) return window.__j1MockUpdateSettings(uid, patch);`
      )
      .replace(
        syncPattern,
        (match) =>
          `${match}\n  if (typeof window !== 'undefined' && window.__j1DisableFirestoreSync) return () => {};`
      );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });
}

test.describe('Task J1 E2E — v1 -> v2 Migration, Week 1 JS Track, Filter & Monday Briefing', () => {
  test('migrates v1 user after backup download, updates Month 1 & Dashboard progress, filters JS track, and shows JS in Monday Daily Briefing', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 840 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
      console.error('[PW PAGEERROR]', err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('[PW CONSOLE ERROR]', msg.text());
    });

    // Set wall-clock Date to Monday Jan 5, 2026 09:00 AM cleanly without altering rAF / Framer Motion timers
    await page.addInitScript(() => {
      const RealDate = Date;
      const anchorRealMs = RealDate.now();
      const targetStartMs = new RealDate(2026, 0, 5, 9, 0, 0).getTime();
      const MockDate = class extends RealDate {
        constructor(...args: unknown[]) {
          if (args.length === 0) {
            super(targetStartMs + (RealDate.now() - anchorRealMs));
          } else {
            super(...(args as [number]));
          }
        }
        static now() {
          return targetStartMs + (RealDate.now() - anchorRealMs);
        }
      };
      (window as unknown as { Date: typeof Date }).Date = MockDate as unknown as typeof Date;
    });

    await installMockTransportRoutes(page);

    // Boot Vite entry module graph on /login first
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });

    const clockInfo = await page.evaluate(() => {
      const d = new Date();
      return { day: d.getDay(), iso: d.toISOString() };
    });
    expect(clockInfo.day).toBe(1); // Monday

    // Mount full authenticated router/providers in v1 state
    await page.evaluate(async () => {
      // Extract the exact prebundled Vite module URLs used by the app so React + Router share single instances
      const [protectedSrc, mainSrc] = await Promise.all([
        fetch('/src/features/auth/ProtectedRoute.tsx').then((r) => r.text()),
        fetch('/src/main.tsx').then((r) => r.text()),
      ]);
      const reactUrl =
        /["']([^"']*\/deps\/react\.js[^"']*)["']/.exec(mainSrc)?.[1] ||
        /["']([^"']*\/deps\/react\.js[^"']*)["']/.exec(protectedSrc)?.[1] ||
        '/node_modules/.vite/deps/react.js';
      const domUrl =
        /["']([^"']*\/deps\/react-dom_client\.js[^"']*)["']/.exec(mainSrc)?.[1] ||
        '/node_modules/.vite/deps/react-dom_client.js';
      const routerUrl =
        /["']([^"']*\/deps\/react-router-dom\.js[^"']*)["']/.exec(protectedSrc)?.[1] ||
        '/node_modules/.vite/deps/react-router-dom.js';

      const { ProtectedRoute } = await import('/src/features/auth/ProtectedRoute.tsx');
      const { AuthContext } = await import('/src/features/auth/useAuth.ts');
      const { MotionProvider } = await import('/src/motion/MotionProvider.tsx');
      const { ToastContainer } = await import('/src/components/ui/Toast.tsx');
      const { DashboardPage } = await import('/src/features/dashboard/DashboardPage.tsx');
      const { RoadmapPage } = await import('/src/features/roadmap/RoadmapPage.tsx');
      const { MonthPage } = await import('/src/features/roadmap/MonthPage.tsx');
      const { WeekPage } = await import('/src/features/week/WeekPage.tsx');

      const ReactMod = await import(reactUrl);
      const React = ReactMod.default || ReactMod;
      const DomMod = await import(domUrl);
      const createRoot = DomMod.createRoot || DomMod.default?.createRoot;
      const RouterMod = await import(routerUrl);
      const MemoryRouter = RouterMod.MemoryRouter || RouterMod.default?.MemoryRouter;
      const Routes = RouterMod.Routes || RouterMod.default?.Routes;
      const Route = RouterMod.Route || RouterMod.default?.Route;
      const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
      const { SEED_WEEKS, SEED_TASKS, KEY_PROJECTS, LEARNING_RESOURCES } = await import(
        '/src/data/roadmap.ts'
      );
      const { OLD_V1_WEEK_TITLES, OLD_V1_DEFAULT_TITLES } = await import(
        '/src/data/roadmapLegacyV1.ts'
      );
      const { runRoadmapMigrationWithAdapter } = await import('/src/lib/roadmapMigration.ts');
      const { computeWeekDates } = await import('/src/utils/progress.ts');

      const startDate = '2026-01-05';
      let memVersion = 1;
      let memJournal: Record<string, unknown> | null = null;

      const v1Weeks = SEED_WEEKS.map((w) => {
        const legacy = OLD_V1_WEEK_TITLES[w.id];
        const { startDate: s, endDate: e } = computeWeekDates(startDate, w.index);
        return {
          id: w.id,
          index: w.index,
          month: w.month,
          title: legacy?.title ?? w.title,
          theme: legacy?.theme ?? w.theme,
          startDate: s,
          endDate: e,
          status: w.index === 1 ? 'In Progress' : 'Upcoming',
          reflection: '',
        };
      });

      const v2ById = new Map(SEED_TASKS.map((t) => [t.id, t]));
      const v1Tasks: Array<Record<string, unknown>> = Object.keys(OLD_V1_DEFAULT_TITLES).map(
        (id, idx) => {
          const match = id.match(/^(w\d+)-/);
          const weekId = match ? match[1] : 'w1';
          const v2Match = v2ById.get(id);
          return {
            id,
            weekId,
            title: OLD_V1_DEFAULT_TITLES[id],
            type: v2Match?.type ?? (id === 'w4-t3' ? 'build' : 'study'),
            estMinutes: v2Match?.estMinutes ?? (id === 'w4-t3' ? 120 : 105),
            order: v2Match?.order ?? ((idx % 6) + 1),
            done: id === 'w1-t1',
            completedAt: id === 'w1-t1' ? '2026-01-05T08:00:00.000Z' : null,
            notes: id === 'w1-t1' ? 'Completed v1 Java starter exercises' : '',
            timeSpentMin: id === 'w1-t1' ? 80 : 0,
            resourceLink: '',
          };
        }
      );

      for (const s of SEED_TASKS) {
        if (!OLD_V1_DEFAULT_TITLES[s.id] && !s.id.includes('-js-')) {
          v1Tasks.push({
            id: s.id,
            weekId: s.weekId,
            title: s.title,
            type: s.type,
            estMinutes: s.estMinutes,
            order: s.order,
            done: false,
            completedAt: null,
            notes: '',
            timeSpentMin: 0,
            resourceLink: '',
          });
        }
      }

      // Add a completed custom user task in Week 1
      v1Tasks.push({
        id: 'custom-v1-warmup',
        weekId: 'w1',
        title: 'Custom: review Java input/output idioms',
        type: 'practice',
        estMinutes: 30,
        order: 99,
        done: true,
        completedAt: '2026-01-05T08:15:00.000Z',
        notes: 'Must keep after v2 migration',
        timeSpentMin: 30,
        resourceLink: '',
      });

      const memWeeksMap = new Map(v1Weeks.map((w) => [w.id, { ...w }]));
      const memTasksMap = new Map(v1Tasks.map((t) => [String(t.id), { ...t }]));

      const projects = KEY_PROJECTS.map((p, idx) => ({
        ...p,
        status: idx === 0 ? 'In Progress' : 'Not Started',
        milestones: (p.defaultMilestones || []).map((title: string, mi: number) => ({
          id: `${p.id}-ms-${mi + 1}`,
          title,
          done: false,
        })),
        githubLink: '',
        liveLink: '',
      }));

      const resourcesList = LEARNING_RESOURCES.map((r, idx) => ({
        ...r,
        id: r.id || `res-${idx + 1}`,
      }));

      useRoadmapStore.setState({
        weeks: v1Weeks,
        tasks: v1Tasks,
        leetcode: [],
        projects,
        logs: [],
        resources: resourcesList,
        badges: [],
        loading: false,
        briefingOpen: false,
        commandPaletteOpen: false,
        practiceModalOpen: false,
      });

      const w = window as unknown as {
        __j1DisableFirestoreSync?: boolean;
        __j1MockMigrate?: (uid: string, opts?: Record<string, unknown>) => Promise<unknown>;
        __j1MockToggleTask?: (uid: string, taskId: string, done: boolean) => Promise<void>;
        __j1MockUpdateSettings?: (uid: string, patch: Record<string, unknown>) => Promise<void>;
        __j1SetProfile?: (updater: (prev: Record<string, unknown>) => Record<string, unknown>) => void;
      };
      w.__j1DisableFirestoreSync = true;

      useRoadmapStore.subscribe((s) => {
        if (s.loading) s.setLoading(false);
      });

      const memAdapter = {
        async readState() {
          return {
            previousVersion: memVersion,
            existingWeeks: Array.from(memWeeksMap.values()),
            existingTasks: Array.from(memTasksMap.values()),
            existingJournal: memJournal,
          };
        },
        async commitBatch(ops: Array<Record<string, unknown>>) {
          for (const op of ops) {
            const id = String(op.id);
            if (op.kind === 'setTask') {
              if (op.mergeFalseOnly && memTasksMap.has(id)) continue;
              memTasksMap.set(id, { id, ...(op.data as Record<string, unknown>) });
            } else if (op.kind === 'updateTask') {
              const cur = memTasksMap.get(id);
              if (cur) memTasksMap.set(id, { ...cur, ...(op.patch as Record<string, unknown>) });
            } else if (op.kind === 'deleteTask') {
              memTasksMap.delete(id);
            } else if (op.kind === 'setWeek') {
              memWeeksMap.set(id, { id, ...(op.data as Record<string, unknown>) });
            } else if (op.kind === 'updateWeek') {
              const cur = memWeeksMap.get(id);
              if (cur) memWeeksMap.set(id, { ...cur, ...(op.patch as Record<string, unknown>) });
            }
          }
        },
        async writeJournal(nextJournal: Record<string, unknown>) {
          memJournal = { ...nextJournal };
        },
        async setUserRoadmapVersion(nextVer: number) {
          memVersion = nextVer;
        },
      };

      w.__j1MockMigrate = async (_uid, options = {}) => {
        const res = await runRoadmapMigrationWithAdapter(startDate, memAdapter, options);
        const nextWeeks = Array.from(memWeeksMap.values()).sort(
          (a, b) => Number(a.index) - Number(b.index)
        );
        const nextTasks = Array.from(memTasksMap.values()).sort((a, b) => {
          const wa = Number(String(a.weekId).replace('w', '')) || 0;
          const wb = Number(String(b.weekId).replace('w', '')) || 0;
          return wa !== wb ? wa - wb : Number(a.order) - Number(b.order);
        });
        useRoadmapStore.setState({ weeks: nextWeeks, tasks: nextTasks });
        w.__j1SetProfile?.((prev) => ({ ...prev, roadmapVersion: memVersion }));
        return res;
      };

      w.__j1MockToggleTask = async (_uid, taskId, done) => {
        const cur = memTasksMap.get(taskId);
        if (cur) {
          memTasksMap.set(taskId, {
            ...cur,
            done,
            completedAt: done ? new Date().toISOString() : null,
          });
        }
      };

      w.__j1MockUpdateSettings = async (_uid, patch) => {
        w.__j1SetProfile?.((prev) => ({ ...prev, ...patch }));
      };

      function HarnessApp() {
        const [profile, setProfile] = React.useState({
          uid: 'j1-emulator-user',
          email: 'j1-test@example.com',
          displayName: 'E2E Hero',
          startDate,
          dailyTargetHours: 3.5,
          theme: 'light',
          roadmapVersion: 1,
          showDailyBriefing: true,
          lastBriefingDate: '2025-12-01',
          createdAt: startDate,
        });

        React.useEffect(() => {
          w.__j1SetProfile = (updater) => setProfile((prev) => updater(prev));
          return () => {
            delete w.__j1SetProfile;
          };
        }, []);

        const authValue = React.useMemo(
          () => ({
            user: {
              uid: 'j1-emulator-user',
              email: 'j1-test@example.com',
              emailVerified: true,
              displayName: 'E2E Hero',
            },
            profile,
            loading: false,
            signingIn: false,
            isConfigured: true,
            emailVerified: true,
            signInWithEmail: async () => {},
            resetPassword: async () => true,
            resendVerificationEmail: async () => true,
            refreshEmailVerification: async () => true,
            logout: async () => {},
          }),
          [profile]
        );

        return React.createElement(
          MotionProvider,
          null,
          React.createElement(
            AuthContext.Provider,
            { value: authValue },
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/dashboard'] },
              React.createElement(
                Routes,
                null,
                React.createElement(
                  Route,
                  { element: React.createElement(ProtectedRoute) },
                  React.createElement(Route, {
                    path: '/',
                    element: React.createElement(DashboardPage),
                  }),
                  React.createElement(Route, {
                    path: '/dashboard',
                    element: React.createElement(DashboardPage),
                  }),
                  React.createElement(Route, {
                    path: '/roadmap',
                    element: React.createElement(RoadmapPage),
                  }),
                  React.createElement(Route, {
                    path: '/month/:n',
                    element: React.createElement(MonthPage),
                  }),
                  React.createElement(Route, {
                    path: '/week/:n',
                    element: React.createElement(WeekPage),
                  })
                )
              )
            )
          ),
          React.createElement(ToastContainer)
        );
      }

      const host = document.createElement('div');
      host.id = 'pw-j1-host';
      document.body.innerHTML = '';
      document.body.appendChild(host);
      createRoot(host).render(React.createElement(HarnessApp));
    });

    // 1. Update modal appears automatically for v1 user (and Daily Briefing is suppressed until update)
    console.log('[E2E] Waiting for migration modal...');
    const modal = page.getByTestId('roadmap-migration-modal');
    await expect(modal).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Roadmap update: JavaScript added from Week 1' })
    ).toBeVisible();

    // 2. Download JSON backup before updating
    console.log('[E2E] Downloading JSON backup...');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('migration-backup-btn').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^ai-roadmap-backup-.*\.json$/);
    const downloadedPath = await download.path();
    expect(downloadedPath).toBeTruthy();
    const backupJson = JSON.parse(fs.readFileSync(downloadedPath!, 'utf8'));
    expect(backupJson.version).toBe(1);
    expect(backupJson.tasks.length).toBe(145); // 144 v1 seed + 1 custom task
    expect(backupJson.tasks.find((t: { id: string }) => t.id === 'w1-t1')?.done).toBe(true);
    await expect(page.getByTestId('migration-backup-confirmed')).toBeVisible();

    // 3. Click "Update my roadmap"
    console.log('[E2E] Clicking Update my roadmap...');
    await page.getByTestId('migration-confirm-btn').click();
    await expect(modal).toHaveCount(0);
    await expect(page.getByText('JavaScript added from Week 1').first()).toBeVisible();

    // Handle Daily Briefing if ProtectedRoute auto-opened it right after migration finished
    const briefingDialog = page.locator('[aria-labelledby="briefing-heading"]');
    await briefingDialog.waitFor({ state: 'visible', timeout: 2500 }).catch(() => null);
    if (await briefingDialog.isVisible()) {
      await briefingDialog.getByRole('button', { name: 'Close Daily Briefing' }).click();
      await expect(briefingDialog).toHaveCount(0);
    }

    // 4. Verify Dashboard "What's new" banner + initial Month 1 stats (2 done, +16 W1-W4 JS added, -1 W4 dup = 39)
    console.log('[E2E] Checking Whats New banner & Month 1 count...');
    const whatsNewBanner = page.getByTestId('whats-new-v2-banner');
    await expect(whatsNewBanner).toBeVisible();
    await expect(page.getByText('2/39 tasks').first()).toBeVisible();

    // 5. Open Week 1 via "Open Week 1 JS"
    console.log('[E2E] Navigating to Week 1...');
    await whatsNewBanner.getByRole('button', { name: /Open Week 1 JS/i }).click();
    await expect(page.getByRole('heading', { name: /Week 1: Java \+ JS Basics/i })).toBeVisible();

    // Verify JS tasks and preserved ticked v1 task exist cleanly
    const jsCheckbox1 = page.getByRole('checkbox', {
      name: /Node\.js \+ VS Code \+ console/i,
    });
    const javaCheckbox1 = page.getByRole('checkbox', {
      name: /Java: study variables, primitive data types/i,
    });
    await expect(jsCheckbox1).toBeVisible();
    await expect(javaCheckbox1).toBeChecked();

    // 6. Test Track Filter ("JS" / "Java" / "All")
    const filterGroup = page.getByRole('group', { name: 'Filter week tasks by track' });
    await expect(page.getByText(/JS\s+0\/4/i).first()).toBeVisible();

    await filterGroup.getByRole('button', { name: 'JS' }).click();
    await expect(jsCheckbox1).toBeVisible();
    await expect(javaCheckbox1).toHaveCount(0);

    await filterGroup.getByRole('button', { name: 'Java' }).click();
    await expect(javaCheckbox1).toBeVisible();
    await expect(jsCheckbox1).toHaveCount(0);

    await filterGroup.getByRole('button', { name: 'JS' }).click();
    await expect(jsCheckbox1).toBeVisible();

    // 7. Tick one JS task (`w1-js-01`) via its accessible <label> and return to Dashboard -> verify progress updates
    await page.locator('label', { has: jsCheckbox1 }).click();
    await expect(jsCheckbox1).toBeChecked();

    await page.getByRole('link', { name: /Dashboard/i }).first().click();
    await expect(page.getByTestId('whats-new-v2-banner')).toHaveCount(0); // Shown only once
    await expect(page.getByText('3/39 tasks').first()).toBeVisible(); // Month 1 done count rose 2 -> 3
    await expect(page.getByText('3/171 done').first()).toBeVisible(); // Overall progress (170 v2 + 1 custom)

    // 8. Open Daily Briefing on Monday -> verify JS focus & JS task visible
    await page.getByRole('button', { name: /Today's Plan|Plan/i }).first().click();
    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Mon Focus Goal/i)).toBeVisible();
    await expect(dialog.getByText(/Java \+ DSA \+ JS/i)).toBeVisible();

    // Step 2: What to Study Today -> ensure JS tasks appear & filter works
    await dialog.getByRole('button', { name: 'Next' }).click();
    await expect(dialog.getByText(/What to Study Today/i)).toBeVisible();
    const briefingTrackGroup = dialog.getByRole('group', { name: 'Filter Daily Briefing tasks by track' });
    await briefingTrackGroup.getByRole('button', { name: 'JS' }).click();
    await expect(
      dialog.getByText(/JS: practice operators, conditionals|JS: write 5 starter programs/i).first()
    ).toBeVisible();

    await context.close();
    expect(pageErrors).toEqual([]);
  });
});
