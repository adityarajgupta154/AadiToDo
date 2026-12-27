// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-6XUUJHQUEN
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/a2z');

async function installIconTestMocks(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__s4IconMockAuth) {
    return window.__s4IconMockAuth();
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
    const syncFn = /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/;
    body = body.replace(
      syncFn,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__s4IconInitStore) { window.__s4IconInitStore(); return; }`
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
    const hooks: Array<[RegExp, string]> = [
      [
        /export\s+function\s+subscribeA2zProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s4SubA2zProgress) return window.__s4SubA2zProgress(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s4UpdateA2zItem) return window.__s4UpdateA2zItem(uid, sectionId, itemId, patch);`,
      ],
      [
        /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s4SubA2zSettings) return window.__s4SubA2zSettings(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s4UpdateA2zSettings) return window.__s4UpdateA2zSettings(uid, patch);`,
      ],
    ];
    for (const [re, inject] of hooks) {
      body = body.replace(re, (m) => `${m}\n  ${inject}`);
    }
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const TODAY = new Date().toISOString().slice(0, 10);
    const mockUser = {
      uid: 's4-icon-user',
      email: 'icons@example.com',
      displayName: 'Icon Tester',
    };
    const mockProfile = {
      uid: 's4-icon-user',
      displayName: 'Icon Tester',
      email: 'icons@example.com',
      startDate: TODAY,
      dailyTargetHours: 3.5,
      theme: 'light',
      roadmapVersion: 2,
      animationLevel: 'full',
      lastBriefingDate: TODAY,
      showDailyBriefing: false,
    };

    const w = window as unknown as Record<string, unknown>;
    w.__s4IconMockAuth = () => ({
      user: mockUser,
      profile: mockProfile,
      loading: false,
      firebaseConfigured: true,
      loginWithGoogle: async () => {},
      loginWithEmail: async () => {},
      logout: async () => {},
      refreshProfile: async () => {},
    });

    const progData: Record<string, { items: Record<string, Record<string, unknown>> }> = {};
    let settingsData: Record<string, unknown> = { paceTargetPerWeek: 15, autoLogMode: 'never' };

    w.__s4SubA2zProgress = (_uid: string, onData: (m: Record<string, unknown>) => void) => {
      onData({ ...progData });
      return () => {};
    };
    w.__s4UpdateA2zItem = async (
      _uid: string,
      sectionId: string,
      itemId: string,
      patch: Record<string, unknown>
    ) => {
      if (!progData[sectionId]) progData[sectionId] = { items: {} };
      const prev = progData[sectionId].items[itemId] ?? { done: false };
      progData[sectionId].items[itemId] = { ...prev, ...patch };
    };
    w.__s4SubA2zSettings = (_uid: string, onData: (s: unknown) => void) => {
      onData(settingsData);
      return () => {};
    };
    w.__s4UpdateA2zSettings = async (_uid: string, patch: Record<string, unknown>) => {
      settingsData = { ...settingsData, ...patch };
    };

    w.__s4IconInitStore = () => {
      void import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        const st = useRoadmapStore.getState();
        if (st.weeks.length > 0) return;
        st.setWeeks([
          {
            id: 'w1',
            index: 1,
            month: 1,
            title: 'Java + JS Basics',
            theme: 'Foundations',
            startDate: TODAY,
            endDate: TODAY,
            status: 'In Progress',
            reflection: '',
          },
        ]);
        st.setTasks([]);
        st.setLeetcode([]);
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

test.describe('Task S4 A2Z Exact takeUforward & LeetCode Icon Behaviour', () => {
  test('opens exact TUF pages, hides unverified LC icons, moves LC search into menu, and does not overflow', async ({
    browser,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    // Intercept external links so clicks open offline cleanly while asserting exact URLs
    await context.route('https://takeuforward.org/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>TUF Problem</h1>' })
    );
    await context.route('https://leetcode.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>LeetCode Problem</h1>' })
    );

    const page = await context.newPage();
    await installIconTestMocks(page);

    // 1. Two Sum: verified TUF + verified LeetCode icon
    await page.goto('/roadmap/a2z#arrays/faqs-medium', { waitUntil: 'networkidle' });
    const twoSumId = 'arrays/faqs-medium/two-sum';
    await page.waitForSelector(`[data-a2z-item-id="${twoSumId}"]`);

    const twoSumTuf = page.getByTestId(`a2z-tuf-link-${twoSumId}`);
    await expect(twoSumTuf).toHaveAttribute('data-tuf-mode', 'verified');
    await expect(twoSumTuf).toHaveAttribute('href', 'https://takeuforward.org/practice/dsa/two-sum');

    const [tufPopup1] = await Promise.all([
      context.waitForEvent('page'),
      twoSumTuf.click(),
    ]);
    expect(tufPopup1.url()).toBe('https://takeuforward.org/practice/dsa/two-sum');
    await tufPopup1.close();

    // Clicking icon must NEVER auto-tick the checkbox
    await expect(
      page.locator(`[data-a2z-item-id="${twoSumId}"] input[type="checkbox"]`)
    ).not.toBeChecked();

    // Two Sum has verified LeetCode icon
    const twoSumLc = page.getByTestId(`a2z-lc-link-${twoSumId}`);
    await expect(twoSumLc).toBeVisible();
    const [lcPopup] = await Promise.all([
      context.waitForEvent('page'),
      twoSumLc.click(),
    ]);
    expect(lcPopup.url()).toBe('https://leetcode.com/problems/two-sum/');
    await lcPopup.close();

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-s4-icons-desktop.png') });

    // 2. Linear Search: exact TUF link, NO LeetCode main icon, search inside "..." menu
    await page.goto('/roadmap/a2z#arrays/fundamentals', { waitUntil: 'networkidle' });
    const linearId = 'arrays/fundamentals/linear-search';
    await page.waitForSelector(`[data-a2z-item-id="${linearId}"]`);
    const linearTuf = page.getByTestId(`a2z-tuf-link-${linearId}`);
    await expect(linearTuf).toHaveAttribute(
      'href',
      'https://takeuforward.org/practice/dsa/linear-search'
    );
    await expect(page.getByTestId(`a2z-lc-link-${linearId}`)).toHaveCount(0);

    const [tufPopup2] = await Promise.all([
      context.waitForEvent('page'),
      linearTuf.click(),
    ]);
    expect(tufPopup2.url()).toBe('https://takeuforward.org/practice/dsa/linear-search');
    await tufPopup2.close();

    // Verify Search on LeetCode is inside "..." menu
    await page.getByTestId(`a2z-more-${linearId}`).click();
    await expect(page.getByTestId(`a2z-menu-lc-search-${linearId}`)).toContainText(
      'Search on LeetCode (may not match exactly)'
    );
    await page.keyboard.press('Escape');

    // 3. Rat in a Maze: exact TUF link, NO LeetCode main icon, no horizontal overflow on 390px mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/roadmap/a2z#recursion/faqs-hard', { waitUntil: 'networkidle' });
    const mazeId = 'recursion/faqs-hard/rat-in-a-maze';
    await page.waitForSelector(`[data-a2z-item-id="${mazeId}"]`);
    const mazeTuf = page.getByTestId(`a2z-tuf-link-${mazeId}`);
    await expect(mazeTuf).toHaveAttribute(
      'href',
      'https://takeuforward.org/practice/dsa/rat-in-a-maze'
    );
    await expect(page.getByTestId(`a2z-lc-link-${mazeId}`)).toHaveCount(0);

    const [tufPopup3] = await Promise.all([
      context.waitForEvent('page'),
      mazeTuf.click(),
    ]);
    expect(tufPopup3.url()).toBe('https://takeuforward.org/practice/dsa/rat-in-a-maze');
    await tufPopup3.close();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-s4-icons-mobile-390.png') });

    await context.close();
  });
});
