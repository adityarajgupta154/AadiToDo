// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OTDMJSKER3
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_ROOT = path.resolve(process.cwd(), 'docs/screenshots/a2z');

const OVERFLOW_VIEWPORTS = [
  { name: '320x700', width: 320, height: 700, isMobile: true, hasTouch: true },
  { name: '360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
  { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '430x932', width: 430, height: 932, isMobile: true, hasTouch: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: '1024x768', width: 1024, height: 768, isMobile: false, hasTouch: false },
  { name: '1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
] as const;

async function installS2MockRoutes(page: Page) {
  // 1. Mock Auth context hook so ProtectedRoute & AppShell behave as a signed-in user across reloads
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__s2MockAuth) {
    return window.__s2MockAuth();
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

  // 2. Neutralize global Firebase snapshot subscriptions in useRoadmapData while keeping store ready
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
        `${m}\n  if (typeof window !== 'undefined' && window.__s2InitRoadmapStore) { window.__s2InitRoadmapStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  // 3. Back A2Z Firestore reads/writes with localStorage so page.reload() keeps state cleanly
  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    const subProg = /export\s+function\s+subscribeA2zProgress\s*\([^)]*\)\s*\{/;
    const updProg = /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/;
    const remProg = /export\s+async\s+function\s+removeA2zItemProgress\s*\([^)]*\)\s*\{/;
    const subSet = /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/;
    const updSet = /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/;
    const setOv = /export\s+async\s+function\s+setA2zLinkOverride\s*\([^)]*\)\s*\{/;

    if (!subProg.test(body) || !updProg.test(body) || !subSet.test(body)) {
      throw new Error('Could not locate A2Z Firestore functions in firestoreService.ts');
    }

    body = body
      .replace(
        subProg,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2SubA2zProgress) return window.__s2SubA2zProgress(uid, onData, onError);`
      )
      .replace(
        updProg,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2UpdateA2zItem) return window.__s2UpdateA2zItem(uid, sectionId, itemId, patch);`
      )
      .replace(
        remProg,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2RemoveA2zItem) return window.__s2RemoveA2zItem(uid, sectionId, itemId);`
      )
      .replace(
        subSet,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2SubA2zSettings) return window.__s2SubA2zSettings(uid, onData, onError);`
      )
      .replace(
        updSet,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2UpdateA2zSettings) return window.__s2UpdateA2zSettings(uid, patch);`
      )
      .replace(
        setOv,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__s2SetA2zOverride) return window.__s2SetA2zOverride(uid, itemId, override);`
      );

    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  // 4. Register init script so auth, roadmap store & persistent localStorage A2Z mock work on initial load AND reload()
  await page.addInitScript(() => {
    const STORAGE_KEY = 'ai-roadmap-s2-mock-a2z';
    const w = window as unknown as Record<string, unknown>;

    function readMockDb(): {
      progress: Record<string, { updatedAt: string; items: Record<string, Record<string, unknown>> }>;
      settings: Record<string, unknown>;
    } {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
      return { progress: {}, settings: { paceTargetPerWeek: 15, collapsedGroups: [] } };
    }

    function writeMockDb(db: unknown) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }

    w.__s2MockAuth = () => ({
      user: {
        uid: 's2-test-uid',
        email: 'adityarajguptacahs@gmail.com',
        emailVerified: true,
        displayName: 'Adi Test',
      },
      profile: {
        displayName: 'Adi Test',
        email: 'adityarajguptacahs@gmail.com',
        startDate: '2026-12-01',
        dailyTargetHours: 3.5,
        createdAt: '2026-12-01T00:00:00.000Z',
        theme: 'light',
        showDailyBriefing: false,
        roadmapVersion: 2,
      },
      loading: false,
      signingIn: false,
      isConfigured: true,
      emailVerified: true,
      signInWithEmail: async () => {},
      resetPassword: async () => true,
      resendVerificationEmail: async () => true,
      refreshEmailVerification: async () => true,
      logout: async () => {},
    });

    let seededOnce = false;
    w.__s2InitRoadmapStore = () => {
      if (seededOnce) return;
      seededOnce = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false, syncedUid: 's2-test-uid' });
      });
    };

    const progListeners = new Set<(map: Record<string, unknown>) => void>();
    const setListeners = new Set<(doc: Record<string, unknown>) => void>();

    w.__s2SubA2zProgress = (_uid: string, onData: (m: Record<string, unknown>) => void) => {
      progListeners.add(onData);
      queueMicrotask(() => onData(readMockDb().progress));
      return () => progListeners.delete(onData);
    };

    w.__s2UpdateA2zItem = async (
      _uid: string,
      sectionId: string,
      itemId: string,
      patch: Record<string, unknown>
    ) => {
      const db = readMockDb();
      const sec = db.progress[sectionId] ?? { updatedAt: new Date().toISOString(), items: {} };
      const existing = sec.items[itemId] ?? { done: false };
      const next = { ...existing };
      if (patch.done !== undefined) next.done = patch.done;
      if (patch.clearDoneAt) delete next.doneAt;
      else if (patch.doneAt !== undefined) next.doneAt = patch.doneAt;
      else if (patch.done === true) next.doneAt = new Date().toISOString();
      if (patch.bookmarked !== undefined) next.bookmarked = patch.bookmarked;
      if (patch.note !== undefined) next.note = patch.note;
      if (patch.attempts !== undefined) next.attempts = patch.attempts;
      if (patch.loggedQuestionId !== undefined) next.loggedQuestionId = patch.loggedQuestionId;
      sec.items[itemId] = next;
      sec.updatedAt = new Date().toISOString();
      db.progress[sectionId] = sec;
      writeMockDb(db);
      progListeners.forEach((fn) => fn(db.progress));
    };

    w.__s2RemoveA2zItem = async (_uid: string, sectionId: string, itemId: string) => {
      const db = readMockDb();
      if (db.progress[sectionId]?.items) {
        delete db.progress[sectionId].items[itemId];
        writeMockDb(db);
        progListeners.forEach((fn) => fn(db.progress));
      }
    };

    w.__s2SubA2zSettings = (_uid: string, onData: (doc: Record<string, unknown>) => void) => {
      setListeners.add(onData);
      queueMicrotask(() => onData(readMockDb().settings));
      return () => setListeners.delete(onData);
    };

    w.__s2UpdateA2zSettings = async (_uid: string, patch: Record<string, unknown>) => {
      const db = readMockDb();
      db.settings = { ...db.settings, ...patch };
      writeMockDb(db);
      setListeners.forEach((fn) => fn(db.settings));
    };

    w.__s2SetA2zOverride = async (_uid: string, itemId: string, override: Record<string, unknown>) => {
      const db = readMockDb();
      const prev = (db.settings.linkOverrides as Record<string, unknown>) ?? {};
      db.settings.linkOverrides = { ...prev, [itemId]: override };
      writeMockDb(db);
      setListeners.forEach((fn) => fn(db.settings));
    };
  });
}

async function assertNoLayoutOverlapOrOverflow(page: Page, scopeSelector = '#main-content') {
  const report = await page.evaluate(async (sel) => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;
    const root = document.querySelector(sel) || document.body;

    const boxes: Array<{
      el: Element;
      block: Element;
      text: string;
      rect: { left: number; top: number; right: number; bottom: number };
    }> = [];

    function isVisible(el: Element): boolean {
      let cur: Element | null = el;
      while (cur && cur !== document.documentElement) {
        const s = window.getComputedStyle(cur);
        if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity || '1') <= 0.05) {
          return false;
        }
        cur = cur.parentElement;
      }
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < vh;
    }

    root.querySelectorAll('h1, h2, h3, h4, p, span, a, button').forEach((el) => {
      if (!isVisible(el) || el.closest('svg') || el.closest('[aria-hidden="true"]')) return;
      const s = window.getComputedStyle(el);
      if (s.clip === 'rect(0px, 0px, 0px, 0px)' || s.clipPath === 'inset(50%)') return;

      // Ignore elements scrolled behind opaque sticky top chrome (TopNav / sticky mobile RoadmapModeSwitch)
      // or opaque bottom dock above the mobile tab bar
      const stickyTabs = root.querySelector('[role="tablist"][aria-label="Roadmap mode"]');
      const stickyTabsWrap = stickyTabs?.parentElement;
      const stickyBottom =
        stickyTabsWrap && window.getComputedStyle(stickyTabsWrap).position === 'sticky'
          ? stickyTabsWrap.getBoundingClientRect().bottom
          : 0;
      const bottomDock = document.querySelector('[data-a2z-bottom-dock="true"]');
      const bottomDockTop = bottomDock ? bottomDock.getBoundingClientRect().top : vh;
      const elRect = el.getBoundingClientRect();
      if (
        stickyBottom > 0 &&
        stickyTabs &&
        !stickyTabs.contains(el) &&
        elRect.top < stickyBottom &&
        elRect.bottom <= stickyBottom + 4
      ) {
        return;
      }
      if (
        bottomDock &&
        !bottomDock.contains(el) &&
        elRect.bottom > bottomDockTop &&
        elRect.top >= bottomDockTop - 4
      ) {
        return;
      }

      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent ?? '')
        .join(' ')
        .trim();
      if (!directText) return;
      const block = el.closest('h1, h2, h3, h4, p, a, button, li') || el;

      el.childNodes.forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i += 1) {
          const r = rects[i];
          if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < vh) {
            boxes.push({
              el,
              block,
              text: directText.slice(0, 35),
              rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
            });
          }
        }
      });
    });

    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i += 1) {
      const a = boxes[i];
      for (let j = i + 1; j < boxes.length; j += 1) {
        const b = boxes[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (a.block === b.block || a.block.contains(b.block) || b.block.contains(a.block)) continue;
        const ix = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left));
        const iy = Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top));
        if (ix * iy > 2) {
          overlaps.push(
            `"${a.text}" (${Math.round(a.rect.top)}..${Math.round(a.rect.bottom)}) <-> "${b.text}" (${Math.round(b.rect.top)}..${Math.round(b.rect.bottom)}) (${Math.round(ix * iy)}px²)`
          );
        }
      }
    }

    return { scrollWidth, innerWidth: vw, overlaps };
  }, scopeSelector);

  expect(report.scrollWidth, 'Horizontal overflow detected').toBeLessThanOrEqual(report.innerWidth);
  expect(report.overlaps, `Text overlaps detected: ${report.overlaps.join('; ')}`).toEqual([]);
}

test.describe('Task S2 E2E — Striver A2Z Sheet UI, Persistence, Filters & Layout Audit', () => {
  test('full A2Z workflow, dashboard integration, reload persistence & deep links at 390x844 and 1440x900', async ({
    browser,
  }) => {
    for (const vp of [
      { name: '1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
      { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
    ]) {
      const outDir = path.join(SCREENSHOT_ROOT, vp.name);
      fs.mkdirSync(outDir, { recursive: true });

      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      await installS2MockRoutes(page);

      // 1. Open /roadmap/a2z directly
      await page.goto('/roadmap/a2z', { waitUntil: 'networkidle' });
      await expect(page.getByTestId('a2z-header-card')).toBeVisible();
      await expect(page.getByTestId('a2z-overall-counter')).toContainText('0 / 474');
      await assertNoLayoutOverlapOrOverflow(page);
      await page.screenshot({ path: path.join(outDir, '01-a2z-top.png') });

      // 2. Deep-link check #arrays/faqs-medium expands/scrolls Arrays -> FAQs(Medium)
      await page.goto('/roadmap/a2z#arrays/faqs-medium', { waitUntil: 'networkidle' });
      const twoSumCheckbox = page.locator(
        '[data-a2z-item-id="arrays/faqs-medium/two-sum"] input[type="checkbox"]'
      );
      await expect(twoSumCheckbox).toBeAttached();

      // 3. Tick 3 problems in Arrays
      const idsToTick = [
        'arrays/faqs-medium/two-sum',
        'arrays/faqs-medium/3-sum',
        'arrays/faqs-medium/kadanes-algorithm',
      ];
      for (const id of idsToTick) {
        const label = page.locator(`[data-a2z-item-id="${id}"] label`).first();
        await label.scrollIntoViewIfNeeded();
        await label.click();
      }

      await expect(page.getByTestId('a2z-undo-toast')).toBeVisible();
      await expect(page.getByTestId('a2z-overall-counter')).toContainText('3 / 474');

      // 4. Verify Dashboard A2Z card reflects 3 solved + 3 solved today
      await page.goto('/', { waitUntil: 'networkidle' });
      const dashCard = page.getByTestId('a2z-dashboard-card');
      await dashCard.scrollIntoViewIfNeeded();
      await expect(dashCard).toBeVisible();
      await expect(dashCard).toContainText('3/474');
      await expect(dashCard).toContainText('3 solved today');
      await page.screenshot({ path: path.join(outDir, '02-dashboard-card.png') });

      // 5. Navigate back via Continue button, bookmark, add note, and verify persistence across reload()
      await page.getByTestId('a2z-dashboard-continue').click();
      await expect(page).toHaveURL(/\/roadmap\/a2z/);
      await expect(page.getByTestId('a2z-overall-counter')).toContainText('3 / 474');

      await page.getByTestId('a2z-bookmark-arrays/faqs-medium/two-sum').click();
      await page.getByTestId('a2z-note-arrays/faqs-medium/two-sum').click();
      await page.getByTestId('a2z-note-textarea').fill('Use single-pass complement HashMap');
      await page.getByTestId('a2z-note-save-btn').click();
      await expect(page.getByTestId('a2z-note-textarea')).toBeHidden();

      await page.reload({ waitUntil: 'networkidle' });
      await expect(page.getByTestId('a2z-overall-counter')).toContainText('3 / 474');
      await expect(page.getByTestId('a2z-bookmark-arrays/faqs-medium/two-sum')).toHaveAttribute(
        'aria-pressed',
        'true'
      );

      // Reopen note and confirm saved text persisted
      await page.getByTestId('a2z-note-arrays/faqs-medium/two-sum').click();
      await expect(page.getByTestId('a2z-note-textarea')).toHaveValue(
        'Use single-pass complement HashMap'
      );
      await page.getByTestId('a2z-note-save-btn').click();

      // 6. Edit a link override & confirm Custom badge renders
      await page.getByTestId('a2z-more-arrays/faqs-medium/two-sum').click();
      await page.getByTestId('a2z-menu-edit-links-arrays/faqs-medium/two-sum').click();
      await page.getByTestId('a2z-edit-lc-input').fill('https://leetcode.com/problems/two-sum/');
      await page.getByTestId('a2z-edit-links-save').click();
      await expect(
        page.locator('[data-a2z-item-id="arrays/faqs-medium/two-sum"]')
      ).toContainText('Custom');

      // 7. Search "two sum" & test filters (on desktop directly, on mobile via bottom sheet or search input)
      await page.getByTestId('a2z-search-input').fill('two sum');
      await expect(page.getByTestId('a2z-filtered-results')).toContainText('Two Sum');
      if (!vp.isMobile) {
        await page.getByTestId('a2z-filter-level-Basic').click();
        await expect(page.getByTestId('a2z-filter-count')).toBeVisible();
        await page.getByTestId('a2z-filter-link-lc-direct').click();
      }
      await page.screenshot({ path: path.join(outDir, '03-filtered-results.png') });
      await page.getByRole('button', { name: 'Clear all' }).click();

      // 8. Check Heaps -> FAQs missingItems friendly placeholder
      await page.goto('/roadmap/a2z#heaps/faqs', { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);
      await expect(page.getByTestId('a2z-missing-placeholder-heaps/faqs')).toContainText(
        'Items for this group are missing in the data, will be added soon'
      );
      await assertNoLayoutOverlapOrOverflow(page);
      await page.screenshot({ path: path.join(outDir, '04-heaps-placeholder-and-analytics.png') });

      await context.close();
    }
  });

  test('overlap & horizontal overflow sweep across 320, 360, 390, 430, 768, 1024, 1440 widths', async ({
    browser,
  }) => {
    fs.mkdirSync(path.join(SCREENSHOT_ROOT, 'responsive'), { recursive: true });
    for (const vp of OVERFLOW_VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
      });
      const page = await context.newPage();
      await installS2MockRoutes(page);
      await page.goto('/roadmap/a2z#arrays/faqs-medium', { waitUntil: 'networkidle' });
      await expect(page.getByTestId('a2z-header-card')).toBeVisible();
      await page.waitForTimeout(300);
      await assertNoLayoutOverlapOrOverflow(page);
      await page.screenshot({
        path: path.join(SCREENSHOT_ROOT, 'responsive', `${vp.name}.png`),
      });
      await context.close();
    }
  });
});
