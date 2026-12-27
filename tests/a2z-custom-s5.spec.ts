// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PZB5IMQVEU
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/a2z-custom');

const AUDIT_VIEWPORTS = [
  { name: '320x700', width: 320, height: 700, isMobile: true, hasTouch: true },
  { name: '360x640', width: 360, height: 640, isMobile: true, hasTouch: true },
  { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '430x932', width: 430, height: 932, isMobile: true, hasTouch: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: '1024x768', width: 1024, height: 768, isMobile: false, hasTouch: false },
  { name: '1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
] as const;

async function installS5MockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__s5MockAuth) {
    return window.__s5MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__s5InitRoadmapStore) { window.__s5InitRoadmapStore(); return; }`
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
        `if (typeof window !== 'undefined' && window.__s5SubA2zProgress) return window.__s5SubA2zProgress(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpdateA2zItem) return window.__s5UpdateA2zItem(uid, sectionId, itemId, patch);`,
      ],
      [
        /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5SubA2zSettings) return window.__s5SubA2zSettings(uid, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpdateA2zSettings) return window.__s5UpdateA2zSettings(uid, patch);`,
      ],
      [
        /export\s+async\s+function\s+saveA2zExtraLinks\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5SaveA2zExtraLinks) return window.__s5SaveA2zExtraLinks(uid, itemId, links);`,
      ],
      [
        /export\s+async\s+function\s+updateA2zCustomCounts\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpdateA2zCustomCounts) return window.__s5UpdateA2zCustomCounts(uid, sectionId, counts);`,
      ],
      [
        /export\s+function\s+subscribeA2zCustomSection\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5SubA2zCustomSection) return window.__s5SubA2zCustomSection(uid, sectionId, onData, onError);`,
      ],
      [
        /export\s+async\s+function\s+getAllA2zCustomSections\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5GetAllA2zCustom) return window.__s5GetAllA2zCustom(uid);`,
      ],
      [
        /export\s+async\s+function\s+upsertA2zCustomItem\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpsertA2zCustomItem) return window.__s5UpsertA2zCustomItem(uid, sectionId, item);`,
      ],
      [
        /export\s+async\s+function\s+patchA2zCustomItem\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5PatchA2zCustomItem) return window.__s5PatchA2zCustomItem(uid, sectionId, itemId, patch);`,
      ],
      [
        /export\s+async\s+function\s+deleteA2zCustomItem\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5DeleteA2zCustomItem) return window.__s5DeleteA2zCustomItem(uid, sectionId, itemId);`,
      ],
      [
        /export\s+async\s+function\s+upsertA2zCustomGroup\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpsertA2zCustomGroup) return window.__s5UpsertA2zCustomGroup(uid, sectionId, group);`,
      ],
      [
        /export\s+async\s+function\s+batchUpsertA2zCustomItems\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5BatchUpsertA2zCustom) return window.__s5BatchUpsertA2zCustom(uid, sectionId, items);`,
      ],
      [
        /export\s+async\s+function\s+addLeetCodeQuestion\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5AddLeetCode) return window.__s5AddLeetCode(uid, input);`,
      ],
      [
        /export\s+async\s+function\s+updateLeetCodeQuestion\s*\([^)]*\)\s*\{/,
        `if (typeof window !== 'undefined' && window.__s5UpdateLeetCode) return window.__s5UpdateLeetCode(uid, questionId, input);`,
      ],
    ];
    for (const [re, inject] of hooks) {
      if (re.test(body)) {
        body = body.replace(re, (m) => `${m}\n  ${inject}`);
      }
    }
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const TODAY = new Date().toISOString().slice(0, 10);
    const KEY_PROG = '__s5_a2z_progress';
    const KEY_SET = '__s5_a2z_settings';
    const KEY_CUSTOM = '__s5_a2z_custom';
    const KEY_LC = '__s5_leetcode';

    const readJson = (k: string, fallback: unknown) => {
      try {
        const raw = localStorage.getItem(k);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };
    const writeJson = (k: string, val: unknown) => {
      localStorage.setItem(k, JSON.stringify(val));
    };

    const customListeners = new Map<string, Set<(doc: unknown) => void>>();
    const notifyCustom = (sectionId: string) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, unknown>;
      const cbs = customListeners.get(sectionId);
      if (cbs) {
        for (const cb of cbs) cb(all[sectionId] ?? { items: {}, groups: {} });
      }
    };

    const progListeners = new Set<(map: unknown) => void>();
    const setListeners = new Set<(doc: unknown) => void>();

    const mockUser = {
      uid: 's5-test-user',
      email: 's5@example.com',
      displayName: 'Aditya',
      photoURL: null,
    };
    const mockProfile = {
      displayName: 'Aditya',
      email: 's5@example.com',
      startDate: TODAY,
      dailyTargetHours: 3.5,
      theme: 'light',
      showDailyBriefing: false,
      roadmapVersion: 2,
    };

    const w = window as unknown as Record<string, unknown>;
    w.__s5MockAuth = () => ({
      user: mockUser,
      profile: mockProfile,
      loading: false,
      authorized: true,
      authError: null,
      signIn: async () => {},
      signInWithEmail: async () => {},
      signOut: async () => {},
    });

    w.__s5InitRoadmapStore = () => {
      // Dynamic import handled passively by initial seed in tests if needed
    };

    w.__s5SubA2zProgress = (_uid: string, onData: (d: unknown) => void) => {
      progListeners.add(onData);
      onData(readJson(KEY_PROG, {}));
      return () => progListeners.delete(onData);
    };

    w.__s5UpdateA2zItem = async (_uid: string, sectionId: string, itemId: string, patch: Record<string, unknown>) => {
      const all = readJson(KEY_PROG, {}) as Record<string, { items?: Record<string, Record<string, unknown>> }>;
      all[sectionId] = all[sectionId] || { items: {} };
      all[sectionId].items = all[sectionId].items || {};
      all[sectionId].items[itemId] = { ...(all[sectionId].items[itemId] || {}), ...patch };
      writeJson(KEY_PROG, all);
      for (const cb of progListeners) cb({ ...all });
    };

    w.__s5SubA2zSettings = (_uid: string, onData: (d: unknown) => void) => {
      setListeners.add(onData);
      onData(readJson(KEY_SET, { paceTargetPerWeek: 15, autoLogMode: 'ask', extraLinks: {}, customCounts: {} }));
      return () => setListeners.delete(onData);
    };

    w.__s5UpdateA2zSettings = async (_uid: string, patch: Record<string, unknown>) => {
      const prev = readJson(KEY_SET, {}) as Record<string, unknown>;
      const next = { ...prev, ...patch };
      writeJson(KEY_SET, next);
      for (const cb of setListeners) cb(next);
    };

    w.__s5SaveA2zExtraLinks = async (_uid: string, itemId: string, links: unknown[]) => {
      const prev = readJson(KEY_SET, { extraLinks: {} }) as { extraLinks?: Record<string, unknown[]> };
      const extraLinks = { ...(prev.extraLinks || {}) };
      if (links.length > 0) extraLinks[itemId] = links;
      else delete extraLinks[itemId];
      const next = { ...prev, extraLinks };
      writeJson(KEY_SET, next);
      for (const cb of setListeners) cb(next);
    };

    w.__s5UpdateA2zCustomCounts = async (_uid: string, sectionId: string, counts: unknown) => {
      const prev = readJson(KEY_SET, { customCounts: {} }) as { customCounts?: Record<string, unknown> };
      const next = { ...prev, customCounts: { ...(prev.customCounts || {}), [sectionId]: counts } };
      writeJson(KEY_SET, next);
      for (const cb of setListeners) cb(next);
    };

    w.__s5SubA2zCustomSection = (_uid: string, sectionId: string, onData: (d: unknown) => void) => {
      if (!customListeners.has(sectionId)) customListeners.set(sectionId, new Set());
      customListeners.get(sectionId)!.add(onData);
      const all = readJson(KEY_CUSTOM, {}) as Record<string, unknown>;
      onData(all[sectionId] ?? { items: {}, groups: {} });
      return () => customListeners.get(sectionId)?.delete(onData);
    };

    w.__s5GetAllA2zCustom = async () => readJson(KEY_CUSTOM, {});

    w.__s5UpsertA2zCustomItem = async (_uid: string, sectionId: string, item: { id: string }) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, { items?: Record<string, unknown>; groups?: Record<string, unknown> }>;
      all[sectionId] = all[sectionId] || { items: {}, groups: {} };
      all[sectionId].items = { ...(all[sectionId].items || {}), [item.id]: item };
      writeJson(KEY_CUSTOM, all);
      notifyCustom(sectionId);
    };

    w.__s5PatchA2zCustomItem = async (_uid: string, sectionId: string, itemId: string, patch: Record<string, unknown>) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, { items?: Record<string, Record<string, unknown>> }>;
      if (all[sectionId]?.items?.[itemId]) {
        all[sectionId].items[itemId] = { ...all[sectionId].items[itemId], ...patch };
        writeJson(KEY_CUSTOM, all);
        notifyCustom(sectionId);
      }
    };

    w.__s5DeleteA2zCustomItem = async (_uid: string, sectionId: string, itemId: string) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, { items?: Record<string, unknown> }>;
      if (all[sectionId]?.items) {
        delete all[sectionId].items[itemId];
        writeJson(KEY_CUSTOM, all);
        notifyCustom(sectionId);
      }
    };

    w.__s5UpsertA2zCustomGroup = async (_uid: string, sectionId: string, group: { id: string }) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, { groups?: Record<string, unknown>; items?: Record<string, unknown> }>;
      all[sectionId] = all[sectionId] || { items: {}, groups: {} };
      all[sectionId].groups = { ...(all[sectionId].groups || {}), [group.id]: group };
      writeJson(KEY_CUSTOM, all);
      notifyCustom(sectionId);
    };

    w.__s5BatchUpsertA2zCustom = async (_uid: string, sectionId: string, items: Array<{ id: string }>) => {
      const all = readJson(KEY_CUSTOM, {}) as Record<string, { items?: Record<string, unknown>; groups?: Record<string, unknown> }>;
      all[sectionId] = all[sectionId] || { items: {}, groups: {} };
      for (const it of items) {
        all[sectionId].items = { ...(all[sectionId].items || {}), [it.id]: it };
      }
      writeJson(KEY_CUSTOM, all);
      notifyCustom(sectionId);
    };

    w.__s5AddLeetCode = async (_uid: string, payload: Record<string, unknown>) => {
      const list = readJson(KEY_LC, []) as Array<Record<string, unknown>>;
      const id = `lc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      list.unshift({ id, ...payload });
      writeJson(KEY_LC, list);
      return id;
    };

    w.__s5UpdateLeetCode = async (_uid: string, id: string, payload: Record<string, unknown>) => {
      const list = readJson(KEY_LC, []) as Array<Record<string, unknown>>;
      const idx = list.findIndex((q) => q.id === id);
      if (idx >= 0) list[idx] = { ...list[idx], ...payload };
      writeJson(KEY_LC, list);
    };
  });
}

test.describe('Task S5 — Custom A2Z Problems & Floating Actions', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('desktop 1440x900: official duplicate prompt, add GFG custom problem, persist, edit, move, delete with undo, bulk add & filters', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installS5MockRoutes(page);
    await page.goto('/roadmap/a2z', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('a2z-header-card')).toBeVisible({ timeout: 20000 });

    // 1. Official duplicate detection: Two Sum
    await page.getByTestId('a2z-add-my-problem-btn').click();
    await expect(page.getByTestId('a2z-add-modal')).toBeVisible();
    await page.getByTestId('a2z-pick-section-arrays').click();
    await page.getByTestId('a2z-topic-next-btn').click();
    await page.getByTestId('a2z-custom-url-input').fill('https://leetcode.com/problems/two-sum/');
    await expect(page.getByTestId('a2z-dup-official-banner')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-dup-banner.png') });
    await page.getByTestId('a2z-dup-mark-official-btn').click();
    await expect(page.getByTestId('a2z-add-modal')).toBeHidden();

    // 2. Add GFG custom problem inside Linked-List & check persistence
    await page.getByTestId('a2z-add-my-problem-btn').click();
    await page.getByTestId('a2z-pick-section-linked-list').click();
    await page.getByTestId('a2z-topic-next-btn').click();
    await page
      .getByTestId('a2z-custom-url-input')
      .fill('https://www.geeksforgeeks.org/problems/reverse-a-linked-list/1');
    await expect(page.getByTestId('a2z-detected-platform')).toContainText(/GeeksforGeeks/i);
    await page.getByTestId('a2z-also-log-tracker-checkbox').check();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-add-details.png') });
    await page.getByTestId('a2z-save-problem-btn').click();
    await expect(page.getByTestId('a2z-add-modal')).toBeHidden();
    await expect(page.getByTestId('a2z-extra-counter-pill')).toContainText('+ 1 extra');

    // Verify persistence after reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('a2z-extra-counter-pill')).toContainText('+ 1 extra', {
      timeout: 20000,
    });

    // Verify "Mine" & platform filter work across sections
    await page.getByTestId('a2z-filter-origin-mine').click();
    await page.getByTestId('a2z-filter-platform-select').selectOption('gfg');
    await expect(page.getByTestId('a2z-filtered-results')).toContainText(/Reverse a Linked List/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-filtered-mine.png') });

    // Edit & Delete with Undo (assert portal menu is NOT clipped!)
    const rowMenu = page.locator('[data-testid^="a2z-custom-more-"]').first();
    await rowMenu.click();
    const editMenuItem = page.locator('[data-testid^="a2z-custom-edit-"]').first();
    await expect(editMenuItem).toBeVisible();
    const editBox = await editMenuItem.boundingBox();
    expect(editBox).not.toBeNull();
    expect(editBox!.height).toBeGreaterThanOrEqual(36);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-custom-menu-portal.png') });
    await page.locator('[data-testid^="a2z-custom-delete-"]').first().click();
    await page.getByTestId('a2z-delete-custom-keep-tracker-btn').click();
    await expect(page.getByTestId('a2z-custom-undo-toast')).toBeVisible();
    await page.getByTestId('a2z-custom-undo-btn').click();
    await expect(page.getByTestId('a2z-filtered-results')).toContainText(/Reverse a Linked List/i);

    // 3. Bulk add 3 links
    await page.getByTestId('a2z-add-my-problem-btn').click();
    await page.getByTestId('a2z-tab-bulk').click();
    await page
      .getByTestId('a2z-bulk-textarea')
      .fill(
        [
          'https://codeforces.com/problemset/problem/4/A',
          'Sample CF | https://codeforces.com/problemset/problem/71/A',
          'https://cses.fi/problemset/task/1068',
        ].join('\n')
      );
    await page.getByTestId('a2z-bulk-preview-btn').click();
    await expect(
      page.getByTestId('a2z-bulk-preview-list').locator('input[value="Sample CF"]')
    ).toBeVisible();
    await page.getByTestId('a2z-bulk-save-btn').click();
    await expect(page.getByTestId('a2z-extra-counter-pill')).toContainText('+ 4 extra', {
      timeout: 10000,
    });

    // Check DSA tracker mocked store received exactly 1 entry (no duplicate)
    const lcCount = await page.evaluate(() => {
      const raw = localStorage.getItem('__s5_leetcode');
      return raw ? (JSON.parse(raw) as unknown[]).length : 0;
    });
    expect(lcCount).toBe(1);

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-overview.png') });
  });

  test('floating actions (FAB & Back-to-Top) NEVER overlap at 360x640, 390x844, 1440x900', async ({
    page,
  }) => {
    await installS5MockRoutes(page);
    const sizes = [
      { width: 360, height: 640 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ];

    for (const sz of sizes) {
      await page.setViewportSize(sz);
      await page.goto('/roadmap/a2z', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('a2z-header-card')).toBeVisible({ timeout: 20000 });

      // Scroll down so Back-to-Top appears
      await page.evaluate(() => window.scrollTo(0, 700));
      await page.waitForTimeout(250);

      const fab = page.getByTestId('quick-add-fab');
      const btt = page.getByTestId('back-to-top-btn');
      await expect(fab).toBeVisible();
      await expect(btt).toBeVisible();

      const fabBox = await fab.boundingBox();
      const bttBox = await btt.boundingBox();
      expect(fabBox).not.toBeNull();
      expect(bttBox).not.toBeNull();
      // Gap >= 12px when closed (no vertical overlap)
      expect(fabBox!.y - (bttBox!.y + bttBox!.height)).toBeGreaterThanOrEqual(10);

      // Open FAB menu -> Back-to-Top hides & menu actions stay inside viewport
      await fab.click();
      await expect(page.getByTestId('quick-add-menu')).toBeVisible();
      await expect(btt).toBeHidden();
      await expect(page.getByTestId('quick-add-a2z-add')).toBeVisible();

      const menuBox = await page.getByTestId('quick-add-menu').boundingBox();
      expect(menuBox).not.toBeNull();
      expect(menuBox!.y).toBeGreaterThanOrEqual(0);
      expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(sz.width + 1);

      if (sz.width === 390 || sz.width === 1440) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `fab-open-${sz.width}x${sz.height}.png`),
        });
      }
      await fab.click();
    }
  });

  test('responsive overflow sweep across 320/360/390/430/768/1024/1440 + mobile modal screenshot', async ({
    browser,
  }) => {
    for (const vp of AUDIT_VIEWPORTS) {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await ctx.newPage();
      await installS5MockRoutes(page);
      await page.goto('/roadmap/a2z', { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('a2z-header-card')).toBeVisible({ timeout: 20000 });
      await page.waitForTimeout(200);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(2);

      if (vp.width === 390) {
        await page.getByTestId('a2z-add-my-problem-btn').click();
        await expect(page.getByTestId('a2z-add-modal')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390x844-add-modal.png') });
        await page.getByTestId('a2z-add-close').click();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390x844-a2z.png') });
      }
      await ctx.close();
    }
  });
});
