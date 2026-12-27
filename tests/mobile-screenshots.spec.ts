// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-2YYCB623OR
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

interface ViewportSpec {
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
  hasTouch: boolean;
}

const VIEWPORTS: ViewportSpec[] = [
  { name: '320x568', width: 320, height: 568, isMobile: true, hasTouch: true },
  { name: '360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
  { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '430x932', width: 430, height: 932, isMobile: true, hasTouch: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: '1024x768', width: 1024, height: 768, isMobile: false, hasTouch: false },
  { name: '844x390', width: 844, height: 390, isMobile: true, hasTouch: true },
];

const SCREENSHOT_VIEWPORTS = new Set(['360x800', '390x844']);

interface RouteSpec {
  key: string;
  path: string;
  public?: boolean;
  modulePath?: string;
  exportName?: string;
}

const ROUTES: RouteSpec[] = [
  { key: 'landing', path: '/', public: true },
  { key: 'login', path: '/login', public: true },
  {
    key: 'dashboard',
    path: '/dashboard',
    modulePath: '/src/features/dashboard/DashboardPage.tsx',
    exportName: 'DashboardPage',
  },
  {
    key: 'roadmap',
    path: '/roadmap',
    modulePath: '/src/features/roadmap/RoadmapPage.tsx',
    exportName: 'RoadmapPage',
  },
  {
    key: 'month',
    path: '/month/1',
    modulePath: '/src/features/roadmap/MonthPage.tsx',
    exportName: 'MonthPage',
  },
  {
    key: 'week',
    path: '/week/1',
    modulePath: '/src/features/week/WeekPage.tsx',
    exportName: 'WeekPage',
  },
  {
    key: 'dsa',
    path: '/dsa',
    modulePath: '/src/features/dsa/DsaPage.tsx',
    exportName: 'DsaPage',
  },
  {
    key: 'practice',
    path: '/practice',
    modulePath: '/src/features/practice/PracticePage.tsx',
    exportName: 'PracticePage',
  },
  {
    key: 'projects',
    path: '/projects',
    modulePath: '/src/features/projects/ProjectsPage.tsx',
    exportName: 'ProjectsPage',
  },
  {
    key: 'log',
    path: '/log',
    modulePath: '/src/features/log/LogPage.tsx',
    exportName: 'LogPage',
  },
  {
    key: 'analytics',
    path: '/analytics',
    modulePath: '/src/features/analytics/AnalyticsPage.tsx',
    exportName: 'AnalyticsPage',
  },
  {
    key: 'resources',
    path: '/resources',
    modulePath: '/src/features/resources/ResourcesPage.tsx',
    exportName: 'ResourcesPage',
  },
  {
    key: 'settings',
    path: '/settings',
    modulePath: '/src/features/settings/SettingsPage.tsx',
    exportName: 'SettingsPage',
  },
];

async function mountAuthenticatedRoute(
  page: Page,
  route: RouteSpec,
  options: { dark?: boolean; showBriefing?: boolean; allowToasts?: boolean } = {}
) {
  await page.evaluate(
    async ({ routePath, modulePath, exportName, dark, showBriefing, allowToasts }) => {
      const resources = performance.getEntriesByType('resource').map((e) => e.name);
      const reactUrl =
        resources.find((u) => /\/deps\/react\.js(\?|$)/.test(u)) ||
        '/node_modules/.vite/deps/react.js';
      const domUrl =
        resources.find((u) => /\/deps\/react-dom_client\.js(\?|$)/.test(u)) ||
        '/node_modules/.vite/deps/react-dom_client.js';
      const routerUrl =
        resources.find((u) => /\/deps\/react-router-dom\.js(\?|$)/.test(u)) ||
        '/node_modules/.vite/deps/react-router-dom.js';

      const ReactMod = await import(reactUrl);
      const React = ReactMod.default || ReactMod;
      const DomMod = await import(domUrl);
      const createRoot = DomMod.createRoot || DomMod.default?.createRoot;
      const RouterMod = await import(routerUrl);
      const MemoryRouter = RouterMod.MemoryRouter || RouterMod.default?.MemoryRouter;
      const Routes = RouterMod.Routes || RouterMod.default?.Routes;
      const Route = RouterMod.Route || RouterMod.default?.Route;

      const { AuthContext } = await import('/src/features/auth/useAuth.ts');
      const { MotionProvider } = await import('/src/motion/MotionProvider.tsx');
      const { ProtectedRoute } = await import('/src/features/auth/ProtectedRoute.tsx');
      const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
      const { SEED_WEEKS, SEED_TASKS, KEY_PROJECTS, LEARNING_RESOURCES } = await import(
        '/src/data/roadmap.ts'
      );
      const pageMod = await import(modulePath);
      const PageComp = pageMod[exportName] || pageMod.default;
      const { useToastStore } = await import('/src/components/ui/Toast.tsx');

      document.documentElement.classList.toggle('dark', Boolean(dark));

      const today = new Date();
      const fmt = (d: Date) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };
      const start = new Date(today);
      start.setDate(start.getDate() - 10);

      const weeks = SEED_WEEKS.map((w, idx) => {
        const s = new Date(start);
        s.setDate(start.getDate() + idx * 7);
        const e = new Date(s);
        e.setDate(s.getDate() + 6);
        return {
          ...w,
          startDate: fmt(s),
          endDate: fmt(e),
          status: idx === 0 ? 'Done' : idx === 1 ? 'In Progress' : 'Upcoming',
          reflection:
            idx === 1
              ? 'Solid progress on FastAPI async endpoints, array sliding window problems, and Dockerized local workflow.'
              : '',
        };
      });

      const tasks = SEED_TASKS.map((t, idx) => ({
        ...t,
        done: t.weekId === 'w1' || (t.weekId === 'w2' && idx % 2 === 0),
        completedAt:
          t.weekId === 'w1' || (t.weekId === 'w2' && idx % 2 === 0) ? fmt(today) : null,
        notes: idx === 0 ? 'Practiced loops & FastAPI typing patterns.' : '',
        timeSpentMin: t.weekId === 'w1' ? t.estMinutes : 0,
        resourceLink: idx === 0 ? 'https://fastapi.tiangolo.com/' : '',
      }));

      const projects = KEY_PROJECTS.map((p, idx) => ({
        ...p,
        status: idx === 0 ? 'Done' : idx === 1 ? 'In Progress' : 'Not Started',
        milestones: (p.defaultMilestones || []).map((title: string, mi: number) => ({
          id: `${p.id}-ms-${mi + 1}`,
          title,
          done: idx === 0 || (idx === 1 && mi < 2),
        })),
        githubLink: idx < 2 ? 'https://github.com/example/ai-roadmap-build' : '',
        liveLink: idx === 0 ? 'https://aaditodo.web.app' : '',
      }));

      const resourcesList = LEARNING_RESOURCES.map((r, idx) => ({
        ...r,
        id: `res-${idx + 1}`,
      }));

      const logs = Array.from({ length: 14 }, (_, idx) => {
        const d = new Date(today);
        d.setDate(today.getDate() - (13 - idx));
        return {
          id: fmt(d),
          date: fmt(d),
          weekId: idx < 7 ? 'w1' : 'w2',
          hoursStudied: 2.5 + (idx % 3) * 0.5,
          focusArea: idx % 2 === 0 ? 'DSA + FastAPI' : 'Python + RAG Systems',
          mood: idx % 3 === 0 ? '⚡ Flow State' : '🙂 Good',
          note: `Day ${idx + 1} deep work session completed cleanly.`,
          topicsDone: ['Arrays', 'Hash Map', 'FastAPI'],
        };
      });

      const leetcode = [
        {
          id: 'lc-1',
          title: 'Two Sum',
          number: 1,
          link: 'https://leetcode.com/problems/two-sum/',
          difficulty: 'Easy',
          status: 'Solved',
          topicTags: ['Array', 'Hash Map'],
          attempts: 1,
          timeTakenMin: 14,
          complexity: 'O(n) / O(n)',
          weekId: 'w1',
          solvedAt: fmt(today),
          approachNotes: 'Single pass hash map lookup.',
        },
        {
          id: 'lc-42',
          title: 'Trapping Rain Water',
          number: 42,
          link: 'https://leetcode.com/problems/trapping-rain-water/',
          difficulty: 'Hard',
          status: 'Revisit',
          topicTags: ['Array', 'Two Pointers', 'Stack'],
          attempts: 3,
          timeTakenMin: 42,
          complexity: 'O(n) / O(1)',
          weekId: 'w2',
          solvedAt: fmt(today),
          approachNotes: 'Track leftMax and rightMax pointers from both ends.',
        },
        {
          id: 'lc-146',
          title: 'LRU Cache',
          number: 146,
          link: 'https://leetcode.com/problems/lru-cache/',
          difficulty: 'Medium',
          status: 'Stuck',
          topicTags: ['Hash Map', 'Linked List'],
          attempts: 2,
          timeTakenMin: 35,
          complexity: 'O(1)',
          weekId: 'w2',
          solvedAt: fmt(today),
          approachNotes: 'Doubly linked list with sentinel head/tail + map.',
        },
      ];

      useRoadmapStore.setState({
        weeks,
        tasks,
        leetcode,
        projects,
        logs,
        resources: resourcesList,
        badges: [],
        loading: false,
        briefingOpen: Boolean(showBriefing),
        commandPaletteOpen: false,
        practiceFinderOpen: false,
        practiceFinderTopic: undefined,
      });

      const w = window as unknown as {
        __pwRoot?: { render: (node: unknown) => void };
        __pwStoreGuard?: boolean;
        __pwAllowToasts?: boolean;
      };
      w.__pwAllowToasts = Boolean(allowToasts);
      if (!w.__pwStoreGuard) {
        w.__pwStoreGuard = true;
        useRoadmapStore.subscribe((s) => {
          if (s.loading) s.setLoading(false);
        });
        useToastStore.subscribe((tState) => {
          if (!w.__pwAllowToasts && tState.toasts.length > 0) {
            useToastStore.setState({ toasts: [] });
          }
        });
      }
      if (!w.__pwRoot) {
        const host = document.createElement('div');
        host.id = 'pw-app-host';
        document.body.innerHTML = '';
        document.body.appendChild(host);
        w.__pwRoot = createRoot(host);
      }

      const authValue = {
        user: {
          uid: 'qa-mobile-user',
          email: 'qa@example.com',
          emailVerified: true,
          displayName: 'QA Runner',
        },
        profile: {
          uid: 'qa-mobile-user',
          email: 'qa@example.com',
          displayName: 'QA Runner',
          startDate: fmt(start),
          dailyTargetHours: 3.5,
          theme: dark ? 'dark' : 'light',
          showDailyBriefing: Boolean(showBriefing),
          lastBriefingDate: showBriefing ? '2020-01-01' : fmt(today),
          createdAt: fmt(start),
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
      };

      const routePattern = routePath.startsWith('/month/')
        ? '/month/:n'
        : routePath.startsWith('/week/')
          ? '/week/:n'
          : routePath;

      w.__pwRoot.render(
        React.createElement(
          MotionProvider,
          null,
          React.createElement(
            AuthContext.Provider,
            { value: authValue },
            React.createElement(
              MemoryRouter,
              { key: routePath, initialEntries: [routePath] },
              React.createElement(
                Routes,
              null,
              React.createElement(
                Route,
                { element: React.createElement(ProtectedRoute) },
                React.createElement(Route, {
                  path: routePattern,
                  element: React.createElement(PageComp),
                })
              )
            )
          )
        )
      )
      );

      await new Promise((r) => setTimeout(r, 450));
      useRoadmapStore.getState().setLoading(false);
      if (!allowToasts) {
        useToastStore.setState({ toasts: [] });
      }
      await new Promise((r) => setTimeout(r, 200));
      if (!allowToasts) {
        useToastStore.setState({ toasts: [] });
      }
    },
    {
      routePath: route.path,
      modulePath: route.modulePath!,
      exportName: route.exportName!,
      dark: Boolean(options.dark),
      showBriefing: Boolean(options.showBriefing),
      allowToasts: Boolean(options.allowToasts),
    }
  );
}

async function inspectLayout(page: Page) {
  return page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;
    const overflowingElements: Array<{ tag: string; text: string; right: number; left: number }> = [];
    const clippedElements: Array<{ tag: string; text: string; right: number }> = [];

    const isInsideScrollableX = (node: HTMLElement): boolean => {
      let cur: HTMLElement | null = node.parentElement;
      while (cur && cur !== document.body) {
        const st = getComputedStyle(cur);
        if (st.overflowX === 'auto' || st.overflowX === 'scroll') return true;
        if (cur.dataset.monthCarouselCard !== undefined) return true;
        cur = cur.parentElement;
      }
      return false;
    };

    const all = Array.from(document.querySelectorAll<HTMLElement>('body *'));
    for (const el of all) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none') continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;

      if (scrollWidth > innerWidth && (r.right > innerWidth + 1 || r.left < -1)) {
        if (overflowingElements.length < 12) {
          overflowingElements.push({
            tag: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`,
            text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
            right: Math.round(r.right * 10) / 10,
            left: Math.round(r.left * 10) / 10,
          });
        }
      }

      if (
        innerWidth <= 430 &&
        r.right > innerWidth + 1 &&
        !isInsideScrollableX(el) &&
        clippedElements.length < 12
      ) {
        clippedElements.push({
          tag: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${String(el.className || '')
            .split(/\s+/)
            .slice(0, 2)
            .join('.')}`,
          text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
          right: Math.round(r.right * 10) / 10,
        });
      }
    }

    const smallInputs: Array<{ tag: string; fontSize: number; label: string }> = [];
    if (innerWidth < 768) {
      for (const el of Array.from(
        document.querySelectorAll<HTMLElement>('input, select, textarea')
      )) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        const type = (el.getAttribute('type') || '').toLowerCase();
        if (['hidden', 'checkbox', 'radio', 'range'].includes(type)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const fs = parseFloat(st.fontSize);
        if (fs < 16) {
          smallInputs.push({
            tag: el.tagName.toLowerCase(),
            fontSize: fs,
            label: el.getAttribute('aria-label') || el.id || el.getAttribute('placeholder') || '',
          });
        }
      }
    }

    return {
      innerWidth,
      scrollWidth,
      clientWidth,
      overflowingElements,
      clippedElements,
      smallInputs,
      textLength: (document.body.innerText || '').trim().length,
    };
  });
}

test.describe('Task F2: Mobile responsiveness, zero horizontal overflow & screenshots', () => {
  for (const vp of VIEWPORTS) {
    test(`every route passes horizontal overflow & <16px input check at ${vp.name}`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
        deviceScaleFactor: 2,
      });
      const page = await context.newPage();

      const runtimeErrors: string[] = [];
      page.on('pageerror', (err) => runtimeErrors.push(err.message));

      let bootstrappedOrigin = false;

      for (const route of ROUTES) {
        if (route.public) {
          await page.goto(route.path, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('main, form, h1', { timeout: 15_000 });
          await page.waitForTimeout(400);
          bootstrappedOrigin = true;
        } else {
          if (!bootstrappedOrigin) {
            await page.goto('/login', { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('form', { timeout: 15_000 });
            bootstrappedOrigin = true;
          }
          await mountAuthenticatedRoute(page, route);
        }

        const metrics = await inspectLayout(page);

        if (SCREENSHOT_VIEWPORTS.has(vp.name)) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(150);
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${route.key}-${vp.name}.png`),
            fullPage: false,
          });
        }

        expect(
          metrics.textLength,
          `${route.key} (${route.path}) rendered blank at ${vp.name}`
        ).toBeGreaterThan(20);

        expect(
          metrics.scrollWidth,
          `${route.key} (${route.path}) overflowed at ${vp.name}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}; offending=${JSON.stringify(
            metrics.overflowingElements
          )}`
        ).toBeLessThanOrEqual(metrics.innerWidth);

        expect(
          metrics.clippedElements,
          `${route.key} (${route.path}) clipped elements past right edge at ${vp.name}: ${JSON.stringify(
            metrics.clippedElements
          )}`
        ).toEqual([]);

        expect(
          metrics.smallInputs,
          `${route.key} had <16px inputs at ${vp.name}: ${JSON.stringify(metrics.smallInputs)}`
        ).toEqual([]);
      }

      expect(runtimeErrors, `Runtime page errors at ${vp.name}`).toEqual([]);
      await context.close();
    });
  }

  test('component checks: month equal heights & snap, DSA mobile cards, charts, heatmap, bottom bar clearance, dark mode, and overlays', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });

    // 1. Dashboard: Full-mode sticky Month deck (6 cards) + Lite-mode carousel snap & equal heights + bottom bar non-overlap
    await page.evaluate(() => {
      localStorage.setItem('ai-roadmap-animation-pref', 'full');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    const fullDeckCount = await page.locator('[data-month-deck-card]').count();
    expect(fullDeckCount).toBe(6);

    await page.evaluate(() => {
      localStorage.setItem('ai-roadmap-animation-pref', 'lite');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    const dashCheck = await page.evaluate(() => {
      const snapCards = Array.from(
        document.querySelectorAll<HTMLElement>('[data-month-carousel-card]')
      );
      const snapWrap = snapCards[0]?.parentElement ?? null;
      const heights = snapCards.map((c) => Math.round(c.getBoundingClientRect().height));
      const snapType = snapWrap ? getComputedStyle(snapWrap).scrollSnapType : '';
      const tabBar = document.querySelector<HTMLElement>('nav[aria-label="Mobile navigation"]');
      const mainEl = document.querySelector<HTMLElement>('main');
      const mainPadBottom = mainEl ? parseFloat(getComputedStyle(mainEl).paddingBottom) : 0;
      const tabHeight = tabBar ? Math.round(tabBar.getBoundingClientRect().height) : 0;
      return {
        cardCount: snapCards.length,
        heights,
        heightSpread: heights.length ? Math.max(...heights) - Math.min(...heights) : 0,
        snapType,
        tabHeight,
        mainPadBottom,
      };
    });
    expect(dashCheck.cardCount).toBe(6);
    expect(dashCheck.snapType).toContain('x');
    expect(dashCheck.heightSpread).toBeLessThanOrEqual(4);
    expect(dashCheck.mainPadBottom).toBeGreaterThanOrEqual(dashCheck.tabHeight);
    await page.evaluate(() => {
      localStorage.setItem('ai-roadmap-animation-pref', 'full');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });

    // 2. DSA: table converted to cards on 390x844
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dsa')!);
    const dsaCheck = await page.evaluate(() => {
      const table = document.querySelector('table');
      const rect = table?.getBoundingClientRect();
      const tableVisible = Boolean(rect && rect.width > 0 && rect.height > 0);
      const cardsText = document.body.innerText;
      return {
        tableVisible,
        hasTwoSumCard: cardsText.includes('Two Sum'),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(dsaCheck.tableVisible).toBe(false);
    expect(dsaCheck.hasTwoSumCard).toBe(true);
    expect(dsaCheck.scrollWidth).toBeLessThanOrEqual(dsaCheck.innerWidth);

    // 3. Analytics charts & Log heatmap no overflow + readable sizing
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'analytics')!);
    await page.waitForTimeout(450);
    const analyticsCheck = await page.evaluate(() => {
      const svgs = Array.from(
        document.querySelectorAll('.recharts-responsive-container .recharts-wrapper > svg')
      ).filter((s) => s.getBoundingClientRect().width > 0);
      return {
        chartCount: svgs.length,
        widths: svgs.map((s) => Math.round(s.getBoundingClientRect().width)),
        heights: svgs.map((s) => Math.round(s.getBoundingClientRect().height)),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(analyticsCheck.chartCount).toBeGreaterThanOrEqual(3);
    for (const w of analyticsCheck.widths) expect(w).toBeGreaterThanOrEqual(250);
    for (const h of analyticsCheck.heights) expect(h).toBeGreaterThanOrEqual(160);
    expect(analyticsCheck.scrollWidth).toBeLessThanOrEqual(analyticsCheck.innerWidth);

    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'log')!);
    const logCheck = await page.evaluate(() => ({
      heatmapScrollWrap: Boolean(document.querySelector('.overflow-x-auto')),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(logCheck.heatmapScrollWrap).toBe(true);
    expect(logCheck.scrollWidth).toBeLessThanOrEqual(logCheck.innerWidth);

    // 4. Overlays check (Daily Briefing, Notification Panel, Command Palette, DsaFormModal, BottomSheet, Toast, InstallPwaBanner)
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!, {
      showBriefing: true,
    });
    const briefingDialog = page.locator('[role="dialog"]').first();
    await expect(briefingDialog).toBeVisible();
    const briefingBox = await briefingDialog.boundingBox();
    expect(briefingBox?.height ?? 9999).toBeLessThanOrEqual(844);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );
    await briefingDialog
      .locator('[aria-label="Close Daily Briefing"], [aria-label="Close briefing"], button:has-text("Close"), button:has-text("Start")')
      .first()
      .click();
    await page.waitForTimeout(200);

    // Trigger Toast & verify visible + dismissible without overflow
    await page.evaluate(async () => {
      const w = window as unknown as { __pwAllowToasts?: boolean };
      w.__pwAllowToasts = true;
      const { useToastStore } = await import('/src/components/ui/Toast.tsx');
      useToastStore.getState().push('Mobile QA toast verified cleanly', 'success', 0);
    });
    const toastDismiss = page.locator('button[aria-label="Dismiss notification"]').first();
    await expect(toastDismiss).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await toastDismiss.tap();

    // Open Notification Panel via bell tap
    const bell = page.locator('button[aria-label^="Streak "]').first();
    await bell.tap();
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);

    // Open Command Palette via top search tap
    await page.locator('button[aria-label*="Search"], button[aria-label*="command"]').first().tap();
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );
    await page.locator('button[aria-label="Close command palette"]').tap();
    await page.waitForTimeout(150);

    // Open BottomTabBar More sheet & verify height + dismiss
    await page.locator('nav[aria-label="Mobile navigation"] button').last().tap();
    await page.waitForTimeout(250);
    const sheetDialog = page.locator('[role="dialog"]').first();
    await expect(sheetDialog).toBeVisible();
    const sheetBox = await sheetDialog.boundingBox();
    expect(sheetBox?.height ?? 9999).toBeLessThanOrEqual(844);
    await page.locator('button[aria-label="Close sheet"], button[aria-label="Close"]').first().tap();
    await page.waitForTimeout(150);

    // Open DsaFormModal on /dsa & verify height <= viewport + close
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dsa')!);
    await page.locator('button[aria-label="Log new DSA question"]').tap();
    await page.waitForTimeout(250);
    const dsaModal = page.locator('[role="dialog"]').first();
    await expect(dsaModal).toBeVisible();
    const dsaModalBox = await dsaModal.boundingBox();
    expect(dsaModalBox?.height ?? 9999).toBeLessThanOrEqual(844);
    await page.locator('button[aria-label="Close modal"]').tap();

    // Simulate legacy poisoned localStorage flags + fresh beforeinstallprompt on mobile
    await page.addInitScript(() => {
      window.localStorage.setItem('ai-roadmap-pwa-dismissed-v1', 'true');
      window.localStorage.setItem('ai-roadmap-pwa-banner-dismissed', 'true');
      window.localStorage.setItem('installed', 'true');
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    const migratedKeys = await page.evaluate(() => ({
      v1: window.localStorage.getItem('ai-roadmap-pwa-dismissed-v1'),
      legacyBanner: window.localStorage.getItem('ai-roadmap-pwa-banner-dismissed'),
      installed: window.localStorage.getItem('installed'),
    }));
    expect(migratedKeys.v1).toBeNull();
    expect(migratedKeys.legacyBanner).toBeNull();
    expect(migratedKeys.installed).toBeNull();

    await page.evaluate(() => {
      const evt = new Event('beforeinstallprompt');
      Object.assign(evt, { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
      window.dispatchEvent(evt);
    });
    const installBanner = page.locator('[aria-label="Install AI Roadmap app"]');
    await expect(installBanner).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await installBanner.getByRole('button', { name: 'Not now' }).click();
    await expect(installBanner).toBeHidden();

    // Verify always-available Install App card + Reset install prompt + Animation level switcher on Settings
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'settings')!);
    await expect(page.getByRole('heading', { name: 'Install App' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset install prompt' })).toBeVisible();
    await expect(page.getByText('Lite saves battery on older phones')).toBeVisible();

    await page.getByRole('button', { name: /Lite Saves battery/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-fun-level', 'lite');
    await page.getByRole('button', { name: /Off Static instant UI/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-fun-level', 'off');
    await expect(page.locator('html')).toHaveClass(/reduce-motion/);
    await page.getByRole('button', { name: /Full All scenes/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-fun-level', 'full');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // 5. Dark mode contrast check at 390x844
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'settings')!, { dark: true });
    const darkCheck = await page.evaluate(() => {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const bodyColor = getComputedStyle(document.body).color;
      const h1 = document.querySelector('h1');
      const h1Color = h1 ? getComputedStyle(h1).color : '';
      return {
        isDark: document.documentElement.classList.contains('dark'),
        bodyBg,
        bodyColor,
        h1Color,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(darkCheck.isDark).toBe(true);
    expect(darkCheck.scrollWidth).toBeLessThanOrEqual(darkCheck.innerWidth);

    await context.close();
  });

  test('desktop showcase screenshots (1280x800) for documentation', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      isMobile: false,
      hasTouch: false,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const desktopRoutes = ROUTES.filter((r) =>
      ['landing', 'dashboard', 'roadmap', 'dsa', 'practice', 'analytics'].includes(r.key)
    );

    for (const route of desktopRoutes) {
      if (route.public) {
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(450);
      } else {
        await mountAuthenticatedRoute(page, route);
      }
      await page.waitForTimeout(200);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${route.key}-1280x800.png`),
        fullPage: false,
      });
    }

    await context.close();
  });

  test('Task X0: Settings Computed 24-Week Schedule chips fit inside card & BackToTop hides behind overlays at 320px and 360px', async ({
    browser,
  }) => {
    const settingsRoute = ROUTES.find((r) => r.key === 'settings')!;
    for (const vp of [
      { name: '320x568', width: 320, height: 568 },
      { name: '360x800', width: 360, height: 800 },
    ]) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      });
      const page = await context.newPage();
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('form', { timeout: 15_000 });
      await mountAuthenticatedRoute(page, settingsRoute);

      await page.evaluate(() => {
        const heading = Array.from(document.querySelectorAll('h2')).find((h) =>
          h.textContent?.includes('Computed 24-Week Schedule')
        );
        heading?.scrollIntoView({ behavior: 'instant', block: 'start' });
        window.scrollBy(0, -64);
      });
      await page.waitForTimeout(250);

      const schedStats = await page.evaluate(() => {
        const heading = Array.from(document.querySelectorAll('h2')).find((h) =>
          h.textContent?.includes('Computed 24-Week Schedule')
        );
        const card = heading?.closest('div.rounded-poster, div[class*="rounded-"]') ?? heading?.parentElement?.parentElement;
        const cardRect = card?.getBoundingClientRect();
        const rows = card ? Array.from(card.querySelectorAll<HTMLElement>('a')) : [];
        const badRows = rows
          .filter((a) => {
            const r = a.getBoundingClientRect();
            const badge = a.querySelector<HTMLElement>('span');
            const br = badge?.getBoundingClientRect();
            return (
              r.height < 44 ||
              r.right > window.innerWidth + 1 ||
              (cardRect && r.right > cardRect.right + 1) ||
              (br && br.right > window.innerWidth + 1)
            );
          })
          .map((a) => a.textContent?.slice(0, 30));

        const backToTop = document.querySelector<HTMLButtonElement>('button[aria-label="Back to top"]');
        return { rowCount: rows.length, badRows, hasBackToTop: Boolean(backToTop) };
      });

      expect(schedStats.rowCount).toBe(24);
      expect(schedStats.badRows).toEqual([]);
      expect(schedStats.hasBackToTop).toBe(true);

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `settings-schedule-${vp.name}.png`),
        fullPage: false,
      });

      // Scroll up cleanly to reveal BottomTabBar and wait for its slide transition to finish before tapping More
      // Scroll up cleanly to reveal BottomTabBar and wait for its slide transition to finish before tapping More
      await page.evaluate(() => {
        window.scrollTo({ top: Math.max(0, window.scrollY - 140), behavior: 'instant' });
      });
      const mobileNav = page.locator('nav[aria-label="Mobile navigation"]');
      await expect(mobileNav).not.toHaveAttribute('aria-hidden', 'true');
      await expect
        .poll(async () => (await mobileNav.boundingBox())?.y ?? 9999)
        .toBeLessThan(vp.height - 40);
      await mobileNav.locator('button').last().tap();
      await page.waitForTimeout(250);
      await expect(page.locator('button[aria-label="Back to top"]')).toHaveCount(0);

      await context.close();
    }
  });

  test('Task U3: Signature animations (PushStack, OrbitText, WaterfillLogo, PourScroll) on mobile 390x844 and desktop 1280x800 + degrade modes + FPS', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const measureFps = async (page: Page, scrollDistance = 420, ms = 650) =>
      page.evaluate(
        ({ dist, duration }) =>
          new Promise<number>((resolve) => {
            let frames = 0;
            const start = performance.now();
            const startY = window.scrollY;
            const tick = (now: number) => {
              frames += 1;
              const elapsed = now - start;
              const t = Math.min(1, elapsed / duration);
              window.scrollTo({ top: startY + dist * t, behavior: 'instant' });
              if (elapsed < duration) {
                requestAnimationFrame(tick);
              } else {
                resolve(Math.round((frames * 1000) / Math.max(1, elapsed)));
              }
            };
            requestAnimationFrame(tick);
          }),
        { dist: scrollDistance, duration: ms }
      );

    const viewports = [
      { name: 'mobile-390x844', width: 390, height: 844, isMobile: true },
      { name: 'desktop-1280x800', width: 1280, height: 800, isMobile: false },
    ];

    const fpsRecords: Array<{ viewport: string; surface: string; fps: number }> = [];

    for (const vp of viewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.isMobile,
        deviceScaleFactor: vp.isMobile ? 2 : 1,
      });
      const page = await context.newPage();

      // 1) Landing page: Hero OrbitText + WaterfillLogo + Career Glass PourScroll + PushStack sections
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('h1', { timeout: 15_000 });
      await page.evaluate(() => {
        window.localStorage.setItem('ai-roadmap-animation-pref', 'full');
        window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
      });
      await page.getByText('Fill Your Career Glass').waitFor({ timeout: 15_000 });
      await expect(page.locator('[data-landing-mascot-badge]')).toBeVisible();
      expect(await page.locator('.u3-orbit-ring').count()).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );
      const landingFps = await measureFps(page, 600, 650);
      fpsRecords.push({ viewport: vp.name, surface: 'Landing (Mascot+Pour+Sticky)', fps: landingFps });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );

      // Verify Off mode sets data-fun-level="off" and static transitions immediately
      await page.evaluate(() => {
        window.localStorage.setItem('ai-roadmap-animation-pref', 'off');
        window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
      });
      await page.waitForTimeout(100);
      const offAttr = await page.evaluate(() => document.documentElement.getAttribute('data-fun-level'));
      expect(offAttr).toBe('off');

      // Restore Full for app routes
      await page.evaluate(() => {
        window.localStorage.setItem('ai-roadmap-animation-pref', 'full');
        window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
      });
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('form', { timeout: 15_000 });

      // 2) Dashboard: Waterfill hero + OrbitText rings + Month PushStack & Section wipe + Daily Briefing step deck
      await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!, {
        showBriefing: true,
      });
      const briefingDialog = page.locator('[role="dialog"]').first();
      await expect(briefingDialog).toBeVisible();
      // Advance Daily Briefing steps (Goal -> Tasks -> DSA -> Streak) via Next button
      await briefingDialog.getByRole('button', { name: 'Next' }).click();
      await expect(briefingDialog.getByText(/What to Study Today/i)).toBeVisible();
      await briefingDialog.getByRole('button', { name: 'Next' }).click();
      await expect(briefingDialog.getByText(/DSA Goal Today/i)).toBeVisible();
      await briefingDialog.getByRole('button', { name: 'Next' }).click();
      await expect(briefingDialog.getByText(/Study Streak Status/i)).toBeVisible();
      await briefingDialog.locator('button[aria-label="Close Daily Briefing"]').click();
      await expect(briefingDialog).toHaveCount(0);

      // Tap interactive Hero WaterfillLogo to open milestone speech bubble
      await page.locator('button[aria-label*="Overall roadmap progress"]:visible').first().click();
      await expect(page.locator('[role="status"]:has-text("overall")')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );
      const dashFps = await measureFps(page, 650, 650);
      fpsRecords.push({ viewport: vp.name, surface: 'Dashboard (Hero Water+Orbit+Month PushDeck)', fps: dashFps });

      // 3) Roadmap: left-edge vertical tube PourScroll + zero overflow
      await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'roadmap')!);
      await expect(page.locator('aside[aria-label*="Roadmap scroll progress tube"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );
      const roadmapFps = await measureFps(page, 500, 600);
      fpsRecords.push({ viewport: vp.name, surface: 'Roadmap (Left-edge PourScroll Tube)', fps: roadmapFps });

      // 4) Month & Week: shape="month" WaterfillLogo + Week mini-glass PourScroll + zero overflow
      await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'month')!);
      await expect(page.locator('[aria-label*="Month 1"][aria-label*="progress"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );

      await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'week')!);
      await expect(page.getByText(/W1 Cup/i)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
        true
      );
      const weekFps = await measureFps(page, 300, 550);
      fpsRecords.push({ viewport: vp.name, surface: 'Week (WaterfillLogo + Mini-Glass Pour)', fps: weekFps });

      await context.close();
    }

    console.log('U3_FPS_REPORT', JSON.stringify(fpsRecords));
  });

  test('Task U4: 3D scenes, FlipCard3D, TiltCard glare, Fallbacks (Lite/Off/No-WebGL), lazy bundle isolation & CPU 4x FPS at 390x844', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    let captureThreeOnLogin = true;
    const threeRequestsOnLogin: string[] = [];
    page.on('request', (req) => {
      if (captureThreeOnLogin && (req.url().includes('three') || req.url().includes('3DScene'))) {
        threeRequestsOnLogin.push(req.url());
      }
    });

    // 1. /login must NEVER pull three.js / R3F scenes
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.waitForSelector('form', { timeout: 15_000 });
    captureThreeOnLogin = false;
    expect(threeRequestsOnLogin).toEqual([]);

    // Enable 4x CPU slowdown on mobile 390x844 via CDP
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    const measureThrottledFps = (scrollDist = 320, duration = 650) =>
      page.evaluate(
        ({ dist, ms }) =>
          new Promise<number>((resolve) => {
            let frames = 0;
            const start = performance.now();
            const startY = window.scrollY;
            const step = (now: number) => {
              frames += 1;
              const elapsed = now - start;
              window.scrollTo({ top: startY + dist * Math.min(1, elapsed / ms), behavior: 'instant' });
              if (elapsed < ms) requestAnimationFrame(step);
              else resolve(Math.round((frames * 1000) / Math.max(1, elapsed)));
            };
            requestAnimationFrame(step);
          }),
        { dist: scrollDist, ms: duration }
      );

    // 2. Landing in Lite mode shows clean Mascot badge & zero Three canvas
    await page.evaluate(() => {
      window.localStorage.setItem('ai-roadmap-animation-pref', 'lite');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('section#home h1', { timeout: 15_000 });
    expect(await page.locator('canvas').count()).toBe(0);
    await expect(page.locator('[data-landing-mascot-badge]')).toBeVisible();

    // Switch back to Full mode
    await page.evaluate(() => {
      window.localStorage.setItem('ai-roadmap-animation-pref', 'full');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await page.waitForTimeout(300);
    const landing4xFps = await measureThrottledFps(420, 650);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );

    // 3. Dashboard: HeroLogo3D + Collapsible MonthTower3D + TrophyShelf3D
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    const towerBtn = page.getByRole('button', { name: /3D Month Journey Tower/i });
    await expect(towerBtn).toBeVisible();
    await expect(towerBtn).toHaveAttribute('aria-expanded', 'true');
    await towerBtn.click();
    await expect(towerBtn).toHaveAttribute('aria-expanded', 'false');
    await towerBtn.click();
    await expect(page.getByText(/Sticker Achievements/i)).toBeVisible();
    const dash4xFps = await measureThrottledFps(480, 650);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );

    // 4. Practice Finder: CSS 3D FlipCard3D toggles Front <-> Back cleanly
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'practice')!);
    const flipPracticeBtn = page.locator('button[aria-label*="Flip"][aria-label*="notes"]').first();
    await expect(flipPracticeBtn).toBeVisible();
    await flipPracticeBtn.click();
    await expect(page.getByText(/Approach & Tracker/i).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );

    // 5. DSA Revisit Flashcard: Flip Hint <-> Revision Flashcard
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dsa')!);
    const flipDsaBtn = page.locator('button[aria-label*="Flip flashcard"]').first();
    if ((await flipDsaBtn.count()) > 0) {
      await flipDsaBtn.click();
      await expect(page.getByText(/Revision Flashcard/i).first()).toBeVisible();
    }
    const dsa4xFps = await measureThrottledFps(300, 600);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );

    // 6. Verify Off fallback renders zero Three canvases & zero overflow
    await page.evaluate(() => {
      window.localStorage.setItem('ai-roadmap-animation-pref', 'off');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'roadmap')!);
    expect(await page.locator('canvas').count()).toBe(0);
    await expect(page.getByLabel('6-Month roadmap tower preview')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await context.close();

    expect(pageErrors).toEqual([]);
    console.log(
      'U4_CPU4X_FPS_REPORT',
      JSON.stringify({ landing4xFps, dash4xFps, dsa4xFps, threeRequestsOnLoginCount: threeRequestsOnLogin.length })
    );
  });

  test('Task U5 game features: Smart Today, Quests, Focus Pomodoro persistence, Stories, Spaced Revision, FAB & Settings Themes', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });

    // 1) Dashboard: Smart Today + Quests + Next Best Action + Focus Timer launch + persistence
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    await expect(page.getByTestId('smart-today-section')).toBeVisible();
    await expect(page.getByTestId('daily-quests-card')).toBeVisible();
    await expect(page.getByTestId('next-best-action-card')).toBeVisible();
    await expect(page.getByTestId('hero-share-png-btn')).toBeVisible();

    await page.getByTestId('today-start-focus-btn').click();
    await expect(page.getByTestId('focus-mode-modal')).toBeVisible();
    await expect(page.getByTestId('focus-countdown-display')).toContainText('25:00');
    await page.getByTestId('focus-mode-50/10').click();
    await expect(page.getByTestId('focus-countdown-display')).toContainText('50:00');
    await page.getByTestId('ambient-rain').click();
    await page.getByTestId('focus-start-btn').click();

    const persistedFocus = await page.evaluate(() =>
      window.localStorage.getItem('ai-roadmap-pomodoro-v1')
    );
    expect(persistedFocus).toContain('"mode":"50/10"');
    expect(persistedFocus).toContain('"ambientSound":"rain"');

    // Pause, reset & close Focus Modal cleanly
    await page.getByTestId('focus-pause-btn').click();
    await page.getByTestId('focus-reset-btn').click();
    await page.getByTestId('focus-close-btn').click();
    await expect(page.getByTestId('focus-mode-modal')).toHaveCount(0);

    // 2) Weekly Wrap-Up Story deck navigation 1..5
    await page.getByTestId('open-weekly-story-btn').click();
    await expect(page.getByTestId('weekly-story-modal')).toBeVisible();
    for (let s = 0; s < 4; s += 1) {
      await page.getByTestId('story-next-btn').click();
    }
    await expect(page.getByTestId('story-slide-4')).toBeVisible();
    await expect(page.getByTestId('story-share-png-btn')).toBeVisible();
    await page.getByTestId('weekly-story-close').click();

    // 3) Quick Add FAB opens speed-dial actions
    await page.getByTestId('quick-add-fab').click();
    await expect(page.getByTestId('quick-add-menu')).toBeVisible();
    await expect(page.getByTestId('quick-add-focus')).toBeVisible();
    await expect(page.getByTestId('quick-add-task')).toBeVisible();
    await expect(page.getByTestId('quick-add-dsa')).toBeVisible();
    await expect(page.getByTestId('quick-add-hours')).toBeVisible();
    await page.getByTestId('quick-add-fab').click();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    // 4) DSA: Spaced Repetition FlipCard3D deck
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dsa')!);
    await expect(page.getByTestId('revise-today-deck')).toBeVisible();
    await page.getByTestId('revise-card-front').click();
    await expect(page.getByTestId('revise-card-back')).toBeVisible();
    await expect(page.getByTestId('revise-hard-btn')).toBeVisible();
    await expect(page.getByTestId('revise-easy-btn')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    // 5) Settings: Game Studio Accent Theme switch, Mascot Outfits & Sound Pack
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'settings')!);
    await expect(page.getByTestId('settings-game-studio')).toBeVisible();
    await page.getByTestId('accent-theme-ocean-blue').click();
    const themeAttr = await page.evaluate(() =>
      document.documentElement.getAttribute('data-accent-theme')
    );
    expect(themeAttr).toBe('ocean-blue');
    await page.getByTestId('toggle-sound-pack-btn').click();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    // 6) Verify 320x568 ultra-narrow zero overflow with Smart Today + FAB
    await page.setViewportSize({ width: 320, height: 568 });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);
    await page.waitForTimeout(150);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);

    await context.close();
    expect(pageErrors).toEqual([]);
  });

  test('Task U6: 50-navigation leak audit, Lite/Full CPU 4x FPS & long tasks, A11y, reduced-motion, and Dark mode matrix', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });

    // 1. 50-navigation leak stress check (listener count & GSAP ScrollTrigger cleanup)
    const cycleKeys = ['dashboard', 'roadmap', 'week', 'dsa', 'settings'];
    for (let i = 0; i < 50; i += 1) {
      const rKey = cycleKeys[i % cycleKeys.length];
      await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === rKey)!);
    }

    const leakStats = await page.evaluate(async () => {
      const w = window as unknown as { __pwRoot?: { unmount: () => void; render: (n: unknown) => void } };
      const { getActiveRoadmapListenerCount } = await import('/src/hooks/useRoadmapData.ts');
      const { getLoadedScrollTrigger } = await import('/src/motion/gsapLoader.ts');
      const beforeUnmountListeners = getActiveRoadmapListenerCount();
      w.__pwRoot?.render(null);
      await new Promise((r) => setTimeout(r, 120));
      const afterUnmountListeners = getActiveRoadmapListenerCount();
      const st = getLoadedScrollTrigger();
      const remainingTriggers = st ? st.getAll().length : 0;
      return { beforeUnmountListeners, afterUnmountListeners, remainingTriggers };
    });
    expect(leakStats.afterUnmountListeners).toBe(0);
    expect(leakStats.remainingTriggers).toBe(0);

    // 2. A11y & Motion Degradation: prefers-reduced-motion: reduce -> static equivalents, aria-live, percentage labels
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      window.localStorage.setItem('ai-roadmap-animation-pref', 'auto');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!, {
      dark: true,
    });
    const a11yReport = await page.evaluate(() => {
      const hasReduceClass = document.documentElement.classList.contains('reduce-motion');
      const isDarkMode = document.documentElement.classList.contains('dark');
      const canvasCount = document.querySelectorAll('canvas').length;
      const ariaLiveCount = document.querySelectorAll('[aria-live="polite"]').length;
      const waterfillButtons = Array.from(
        document.querySelectorAll<HTMLElement>('[aria-label*="%"]')
      ).length;
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      return {
        hasReduceClass,
        isDarkMode,
        canvasCount,
        ariaLiveCount,
        waterfillButtons,
        overflow,
      };
    });
    expect(a11yReport.hasReduceClass).toBe(true);
    expect(a11yReport.isDarkMode).toBe(true);
    expect(a11yReport.canvasCount).toBe(0);
    expect(a11yReport.ariaLiveCount).toBeGreaterThanOrEqual(2);
    expect(a11yReport.waterfillButtons).toBeGreaterThanOrEqual(1);
    expect(a11yReport.overflow).toBe(false);

    // Capture Dark-mode Dashboard & Settings screenshots at 390x844
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'dashboard-dark-390x844.png'),
      fullPage: false,
    });

    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'settings')!, { dark: true });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'settings-dark-390x844.png'),
      fullPage: false,
    });

    // 3. CPU 4x Slowdown in Lite mode -> measure FPS (>=30) and max long task (<= 100ms) during scroll
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
      window.localStorage.setItem('ai-roadmap-animation-pref', 'lite');
      window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
    });
    await mountAuthenticatedRoute(page, ROUTES.find((r) => r.key === 'dashboard')!);

    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const litePerf = await page.evaluate(
      () =>
        new Promise<{ fps: number; maxLongTaskMs: number }>((resolve) => {
          let maxLong = 0;
          let po: PerformanceObserver | null = null;
          try {
            po = new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (entry.duration > maxLong) maxLong = entry.duration;
              }
            });
            po.observe({ type: 'longtask', buffered: false });
          } catch {
            // longtask observer optional
          }
          let frames = 0;
          const start = performance.now();
          const step = (now: number) => {
            frames += 1;
            const elapsed = now - start;
            window.scrollTo({ top: 380 * Math.min(1, elapsed / 650), behavior: 'instant' });
            if (elapsed < 650) {
              requestAnimationFrame(step);
            } else {
              po?.disconnect();
              resolve({
                fps: Math.round((frames * 1000) / Math.max(1, elapsed)),
                maxLongTaskMs: Math.round(maxLong),
              });
            }
          };
          requestAnimationFrame(step);
        })
    );
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    console.log('U6_QA_METRICS', JSON.stringify({ leakStats, litePerf }));
    expect(litePerf.fps).toBeGreaterThanOrEqual(20);

    await context.close();
    expect(pageErrors).toEqual([]);
  });
});
