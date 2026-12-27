// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RHD3CNGT6Z
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/a2z-integration');

async function installS3MockRoutes(page: Page) {
  // 1. Mock Auth context hook so ProtectedRoute & AppShell behave as a signed-in user across reloads
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__s3MockAuth) {
    return window.__s3MockAuth();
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

  // 2. Wire useRoadmapSync to seed weeks/tasks + persist leetcode questions in localStorage
  await page.route('**/src/hooks/useRoadmapData.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    const syncFn = /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/;
    if (!syncFn.test(body)) {
      throw new Error('Could not locate useRoadmapSync in useRoadmapData.ts');
    }
    body = body.replace(
      syncFn,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__s3InitRoadmapStore) { window.__s3InitRoadmapStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  // 3. Persist A2Z + LeetCode CRUD in localStorage so /roadmap/a2z -> /dsa -> /week/1 -> / all sync cleanly
  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    const hooks: Array<[RegExp, string]> = [
      [
        /export\s+function\s+subscribeA2zProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3SubA2zProgress) return window.__s3SubA2zProgress(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3UpdateA2zItem) return window.__s3UpdateA2zItem(uid, sectionId, itemId, patch);`,
      ],
      [
        /export\s+async\s+function\s+removeA2zItemProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3RemoveA2zItem) return window.__s3RemoveA2zItem(uid, sectionId, itemId);`,
      ],
      [
        /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3SubA2zSettings) return window.__s3SubA2zSettings(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3UpdateA2zSettings) return window.__s3UpdateA2zSettings(uid, patch);`,
      ],
      [
        /export\s+async\s+function\s+addLeetCodeQuestion\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3AddLeetCode) return window.__s3AddLeetCode(uid, input);`,
      ],
      [
        /export\s+async\s+function\s+updateLeetCodeQuestion\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3UpdateLeetCode) return window.__s3UpdateLeetCode(uid, questionId, input);`,
      ],
      [
        /export\s+async\s+function\s+deleteLeetCodeQuestion\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s3DeleteLeetCode) return window.__s3DeleteLeetCode(uid, questionId);`,
      ],
    ];

    for (const [regex, inject] of hooks) {
      if (!regex.test(body)) {
        throw new Error(`Could not locate function matching ${regex} in firestoreService.ts`);
      }
      body = body.replace(regex, (m) => `${m}\n  ${inject}`);
    }

    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });
}

async function seedS3State(page: Page) {
  await page.addInitScript(() => {
    const TODAY = new Date().toISOString().slice(0, 10);
    const STORAGE_PROG = '__s3_a2z_progress_v1';
    const STORAGE_SET = '__s3_a2z_settings_v1';
    const STORAGE_LC = '__s3_lc_v1';

    const readJson = (k: string, fallback: unknown) => {
      try {
        const raw = window.localStorage.getItem(k);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };
    const writeJson = (k: string, val: unknown) => {
      window.localStorage.setItem(k, JSON.stringify(val));
    };

    const mockUser = {
      uid: 's3-integration-user',
      email: 's3tester@example.com',
      displayName: 'S3 Tester',
    };
    const mockProfile = {
      uid: 's3-integration-user',
      displayName: 'S3 Tester',
      email: 's3tester@example.com',
      startDate: TODAY,
      dailyTargetHours: 3.5,
      theme: 'light',
      roadmapVersion: 2,
      animationLevel: 'off',
      lastBriefingDate: TODAY,
      showDailyBriefing: false,
    };

    window.__s3MockAuth = () => ({
      user: mockUser,
      profile: mockProfile,
      loading: false,
      firebaseConfigured: true,
      loginWithGoogle: async () => {},
      loginWithEmail: async () => {},
      logout: async () => {},
      refreshProfile: async () => {},
    });

    const listenersProg = new Set<(m: Record<string, unknown>) => void>();
    const listenersSet = new Set<(s: unknown) => void>();

    window.__s3SubA2zProgress = (_uid: string, onData: (m: Record<string, unknown>) => void) => {
      listenersProg.add(onData);
      onData(readJson(STORAGE_PROG, {}));
      return () => listenersProg.delete(onData);
    };
    window.__s3UpdateA2zItem = async (
      _uid: string,
      sectionId: string,
      itemId: string,
      patch: Record<string, unknown>
    ) => {
      const map = readJson(STORAGE_PROG, {}) as Record<string, { items: Record<string, Record<string, unknown>> }>;
      const sec = map[sectionId] ?? { items: {} };
      const existing = sec.items[itemId] ?? { done: false };
      const next: Record<string, unknown> = { ...existing };
      if (patch.done !== undefined) next.done = patch.done;
      if (patch.clearDoneAt) delete next.doneAt;
      else if (patch.doneAt !== undefined) next.doneAt = patch.doneAt;
      if (patch.bookmarked !== undefined) next.bookmarked = patch.bookmarked;
      if (patch.note !== undefined) next.note = patch.note;
      if (patch.clearLoggedQuestionId) delete next.loggedQuestionId;
      else if (patch.loggedQuestionId !== undefined) next.loggedQuestionId = patch.loggedQuestionId;
      sec.items[itemId] = next;
      map[sectionId] = { updatedAt: new Date().toISOString(), items: sec.items };
      writeJson(STORAGE_PROG, map);
      listenersProg.forEach((cb) => cb(map));
    };
    window.__s3RemoveA2zItem = async (_uid: string, sectionId: string, itemId: string) => {
      const map = readJson(STORAGE_PROG, {}) as Record<string, { items: Record<string, unknown> }>;
      if (map[sectionId]?.items) {
        delete map[sectionId].items[itemId];
        writeJson(STORAGE_PROG, map);
        listenersProg.forEach((cb) => cb(map));
      }
    };

    window.__s3SubA2zSettings = (_uid: string, onData: (s: unknown) => void) => {
      listenersSet.add(onData);
      onData(readJson(STORAGE_SET, { paceTargetPerWeek: 15, autoLogMode: 'ask' }));
      return () => listenersSet.delete(onData);
    };
    window.__s3UpdateA2zSettings = async (_uid: string, patch: Record<string, unknown>) => {
      const cur = readJson(STORAGE_SET, { paceTargetPerWeek: 15, autoLogMode: 'ask' }) as Record<string, unknown>;
      const next = { ...cur, ...patch };
      writeJson(STORAGE_SET, next);
      listenersSet.forEach((cb) => cb(next));
    };

    window.__s3AddLeetCode = async (_uid: string, input: Record<string, unknown>) => {
      const list = readJson(STORAGE_LC, []) as Array<Record<string, unknown>>;
      const id = `lc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      list.unshift({ id, ...input, createdAt: new Date().toISOString() });
      writeJson(STORAGE_LC, list);
      return id;
    };
    window.__s3UpdateLeetCode = async (_uid: string, id: string, input: Record<string, unknown>) => {
      const list = readJson(STORAGE_LC, []) as Array<Record<string, unknown>>;
      writeJson(
        STORAGE_LC,
        list.map((q) => (q.id === id ? { ...q, ...input } : q))
      );
    };
    window.__s3DeleteLeetCode = async (_uid: string, id: string) => {
      const list = readJson(STORAGE_LC, []) as Array<Record<string, unknown>>;
      writeJson(
        STORAGE_LC,
        list.filter((q) => q.id !== id)
      );
    };

    window.__s3InitRoadmapStore = () => {
      void import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        const st = useRoadmapStore.getState();
        if (st.weeks.length > 0) return;
        st.setWeeks([
          {
            id: 'w1',
            index: 1,
            month: 1,
            title: 'Java + JS Basics & Control Flow',
            theme: 'Language Foundations',
            startDate: TODAY,
            endDate: TODAY,
            status: 'In Progress',
            reflection: '',
          },
        ]);
        st.setTasks([
          {
            id: 'w1-java-01',
            weekId: 'w1',
            title: 'Java: study variables and loops',
            type: 'study',
            track: 'java',
            estMinutes: 60,
            order: 1,
            done: false,
            completedAt: null,
            notes: '',
            timeSpentMin: 0,
            resourceLink: '',
          },
        ]);
        st.setLeetcode(readJson(STORAGE_LC, []) as never[]);
        st.setProjects([]);
        st.setLogs([]);
        st.setResources([]);
        st.setBadges([]);
        st.setQuizAttempts([]);
        st.setQuizStats({});
        st.setTodayQuests(null);
        st.setFocusSessions([]);
        st.setRewards({
          id: 'summary',
          bonusXp: 0,
          freezeTokens: 1,
          freezeWeekKey: '2026-W50',
          frozenDateKeys: [],
          unlockedOutfits: ['classic'],
          lastCelebratedLevel: 1,
          updatedAt: new Date().toISOString(),
        });
        st.setSyncedUid(mockUser.uid);
        st.setLoading(false);
      });
    };
  });
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const res = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    res.scrollWidth,
    `${contextLabel}: scrollWidth ${res.scrollWidth} > innerWidth ${res.innerWidth}`
  ).toBeLessThanOrEqual(res.innerWidth + 1);
}

test.describe('Task S3 — A2Z Sheet Integration Flow', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('ticking verified LC A2Z problem logs once in DSA tracker, updates Week/Today/Analytics/Settings', async ({
    page,
  }) => {
    await installS3MockRoutes(page);
    await seedS3State(page);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Open /roadmap/a2z#arrays/faqs-medium & tick "Two Sum"
    await page.goto('/roadmap/a2z#arrays/faqs-medium', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-a2z-item-id="arrays/faqs-medium/two-sum"]');
    await assertNoHorizontalOverflow(page, 'a2z desktop 1280');

    const twoSumRow = page.locator('[data-a2z-item-id="arrays/faqs-medium/two-sum"]');
    await twoSumRow.locator('label').first().scrollIntoViewIfNeeded();
    await twoSumRow.locator('label').first().click();

    // Verify "Also log in DSA tracker" prompt appears and tap it
    const promptBanner = page.getByTestId('a2z-autolog-prompt');
    await expect(promptBanner).toBeVisible();
    await page.getByTestId('a2z-autolog-confirm-btn').click();
    await expect(promptBanner).toBeHidden();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'a2z-logged-prompt-1280.png') });

    // 2. Open /dsa and verify Two Sum appears ONCE and Month 1 solved counter is 1
    await page.goto('/dsa', { waitUntil: 'networkidle' });
    await expect(page.locator('table').getByText('Two Sum')).toHaveCount(1);
    await expect(page.locator(':text-is("1 / 30")').nth(1)).toBeVisible();
    await assertNoHorizontalOverflow(page, 'dsa desktop 1280');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dsa-synced-1280.png') });

    // 3. Open /week/1 and verify "A2Z This Week (W1)" card with weekly quota & next 3 unsolved
    await page.goto('/week/1', { waitUntil: 'networkidle' });
    const weekA2zCard = page.getByTestId('week-a2z-card');
    await expect(weekA2zCard).toBeVisible();
    await expect(weekA2zCard).toContainText('7 problems quota');
    await assertNoHorizontalOverflow(page, 'week-1 desktop 1280');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'week1-a2z-1280.png') });

    // 4. Open Dashboard (/), verify "DSA from A2Z" + "Daily Quests" + Daily Briefing DSA suggestion
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('today-a2z-suggestion-card')).toBeVisible();
    await expect(page.getByTestId('today-a2z-quiz-btn')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-a2z-1280.png') });

    // Open Today's Briefing modal -> switch to DSA tab -> verify "DSA from A2Z" inside briefing
    await page.locator('[aria-label="Today\'s Plan"], button:has-text("Today\'s Plan")').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('tab', { name: /3\.\s*DSA/i }).click();
    await expect(page.getByRole('dialog').getByTestId('today-a2z-suggestion-card')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'briefing-a2z-1280.png') });
    await page.getByRole('button', { name: 'Close Daily Briefing' }).click();

    // 5. Open /analytics -> verify Striver A2Z Pace & Analytics block
    await page.goto('/analytics', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('analytics-a2z-section')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'analytics desktop 1280');

    // 6. Open /settings -> verify A2Z Settings card
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('a2z-settings-card')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'settings desktop 1280');

    // 7. Mobile check (390x844) on /week/1 and Dashboard
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/week/1', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('week-a2z-card')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'week-1 mobile 390');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'week1-a2z-mobile-390.png') });

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.getByTestId('today-a2z-suggestion-card')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'dashboard mobile 390');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dashboard-a2z-mobile-390.png') });
  });
});
