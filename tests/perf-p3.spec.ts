// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TE3QTM3XT2
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/loading');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function installPerfMocks(
  page: Page,
  options: { animationLevel?: 'full' | 'lite' | 'off'; theme?: 'light' | 'dark'; authLoading?: boolean } = {}
) {
  const { animationLevel = 'full', theme = 'light', authLoading = false } = options;

  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    try {
      const response = await route.fetch();
      let body = await response.text();
      body = body.replace(
        /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
        `export function useAuth() {
  if (typeof window !== 'undefined' && window.__perfMockAuth) {
    return window.__perfMockAuth();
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
    } catch {
      await route.abort().catch(() => {});
    }
  });

  await page.route('**/src/hooks/useRoadmapData.ts*', async (route) => {
    try {
      const response = await route.fetch();
      let body = await response.text();
      const syncFn = /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/;
      body = body.replace(
        syncFn,
        (m) =>
          `${m}\n  if (typeof window !== 'undefined' && window.__perfInitStore) { window.__perfInitStore(); return; }`
      );
      await route.fulfill({
        status: response.status(),
        contentType: 'application/javascript; charset=utf-8',
        body,
      });
    } catch {
      await route.abort().catch(() => {});
    }
  });

  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    try {
      const response = await route.fetch();
      let body = await response.text();
      const hooks: Array<[RegExp, string]> = [
        [
          /export\s+function\s+subscribeA2zProgress\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__perfSubA2zProgress) return window.__perfSubA2zProgress(uid, onData, onError);`,
        ],
        [
          /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__perfUpdateA2zItem) return window.__perfUpdateA2zItem(uid, sectionId, itemId, patch);`,
        ],
        [
          /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__perfSubA2zSettings) return window.__perfSubA2zSettings(uid, onData, onError);`,
        ],
        [
          /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__perfUpdateA2zSettings) return window.__perfUpdateA2zSettings(uid, patch);`,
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
    } catch {
      await route.abort().catch(() => {});
    }
  });

  await page.addInitScript(
    ({ animLevel, modeTheme, isLoading }) => {
      try {
        window.localStorage.setItem('ai-roadmap-theme', modeTheme);
        window.localStorage.setItem('ai-roadmap-animation-pref', animLevel);
        document.documentElement.classList.toggle('dark', modeTheme === 'dark');
      } catch {
        // Ignore storage restrictions
      }

      const TODAY = new Date().toISOString().slice(0, 10);
      const mockUser = {
        uid: 'perf-p3-user',
        email: 'perf@example.com',
        displayName: 'Perf Tester',
      };
      const mockProfile = {
        uid: 'perf-p3-user',
        displayName: 'Perf Tester',
        email: 'perf@example.com',
        startDate: TODAY,
        dailyTargetHours: 3.5,
        theme: modeTheme,
        roadmapVersion: 2,
        animationLevel: animLevel,
        lastBriefingDate: TODAY,
        showDailyBriefing: false,
      };

      const w = window as unknown as Record<string, unknown>;
      w.__perfMockAuth = () => ({
        user: isLoading ? null : mockUser,
        profile: isLoading ? null : mockProfile,
        loading: isLoading,
        firebaseConfigured: true,
        loginWithGoogle: async () => {},
        loginWithEmail: async () => {},
        logout: async () => {},
        refreshProfile: async () => {},
      });

      const progData: Record<string, { items: Record<string, Record<string, unknown>> }> = {};
      let settingsData: Record<string, unknown> = { paceTargetPerWeek: 15, autoLogMode: 'never' };
      const listeners = new Set<(m: Record<string, unknown>) => void>();

      w.__perfSubA2zProgress = (_uid: string, onData: (m: Record<string, unknown>) => void) => {
        listeners.add(onData);
        onData({ ...progData });
        return () => listeners.delete(onData);
      };
      w.__perfUpdateA2zItem = async (
        _uid: string,
        sectionId: string,
        itemId: string,
        patch: Record<string, unknown>
      ) => {
        if (!progData[sectionId]) progData[sectionId] = { items: {} };
        const prev = progData[sectionId].items[itemId] ?? { done: false };
        progData[sectionId].items[itemId] = { ...prev, ...patch };
      };
      w.__perfSubA2zSettings = (_uid: string, onData: (s: unknown) => void) => {
        onData(settingsData);
        return () => {};
      };
      w.__perfUpdateA2zSettings = async (_uid: string, patch: Record<string, unknown>) => {
        settingsData = { ...settingsData, ...patch };
      };

      w.__perfInitStore = () => {
        void import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
          const st = useRoadmapStore.getState();
          if (st.weeks.length > 0) return;
          const weeks = Array.from({ length: 24 }, (_, idx) => {
            const index = idx + 1;
            return {
              id: `w${index}`,
              index,
              month: Math.min(6, Math.ceil(index / 4)) as 1 | 2 | 3 | 4 | 5 | 6,
              title: `Week ${index}: Core Track`,
              theme: 'Applied Engineering',
              startDate: TODAY,
              endDate: TODAY,
              status: (index === 1 ? 'In Progress' : 'Upcoming') as 'In Progress' | 'Upcoming',
              reflection: '',
            };
          });
          st.setWeeks(weeks);
          st.setTasks([
            {
              id: 'w1-t1',
              weekId: 'w1',
              title: 'Java Loops Practice',
              type: 'study',
              track: 'java',
              estMinutes: 45,
              order: 1,
              done: false,
              completedAt: null,
              notes: '',
              timeSpentMin: 0,
              resourceLink: '',
            },
          ]);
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

      const longTasks: number[] = [];
      w.__p3LongTasks = longTasks;
      if (typeof PerformanceObserver !== 'undefined') {
        try {
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              longTasks.push(e.duration);
            }
          }).observe({ entryTypes: ['longtask'] });
        } catch {
          // Ignore unsupported
        }
      }
    },
    { animLevel: animationLevel, modeTheme: theme, isLoading: authLoading }
  );
}

test.describe('Task P3 Performance, Code-Splitting, Loading UX & Leak Verification', () => {
  test('isolates /login chunks from heavy dashboard/analytics/A2Z/quiz/3D/GSAP modules', async ({
    page,
  }) => {
    const requestedUrls: string[] = [];
    page.on('request', (req) => {
      requestedUrls.push(req.url());
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.waitForSelector('button[type="submit"], button:has-text("Sign in")');

    const heavyLeaks = requestedUrls.filter((u) =>
      /AnalyticsPage|A2zSheetPage|data\/a2z\/sheet|leetcodeProblems|quizBank\/topics|three-vendor|HeroLogo3DScene|MonthTower3DScene|\/node_modules\/.*gsap|assets\/gsap-|recharts|DashboardPage/i.test(
        u
      )
    );
    expect(heavyLeaks, `Unexpected heavy modules fetched on /login: ${heavyLeaks.join(', ')}`).toEqual([]);
  });

  test('renders AppSplashScreen with Waterfill A & slow-load retry + RouteProgressBar & RouteSkeletonFallback + loading screenshots', async ({
    page,
  }) => {
    test.setTimeout(90000);

    // 1) Boot splash dark mobile & light desktop screenshots
    await installPerfMocks(page, { authLoading: true, theme: 'light' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="app-splash-screen"]');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'boot-splash-light-desktop.png') });

    // Wait > 3s to assert slow-load Retry UI renders
    await page.waitForSelector('[data-testid="boot-retry-btn"]', { timeout: 5000 });

    // Dark mobile boot splash
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'boot-splash-dark-mobile.png') });

    // 2) RouteSkeletonFallback + RouteProgressBar (150ms+ delay) light mobile & dark desktop
    const ctx2 = await page.context().browser()!.newContext({ viewport: { width: 390, height: 844 } });
    const page2 = await ctx2.newPage();
    await installPerfMocks(page2, { authLoading: false, theme: 'light' });
    await page2.route('**/src/features/analytics/AnalyticsPage.tsx*', async (route) => {
      await new Promise((r) => setTimeout(r, 700));
      await route.continue();
    });

    await page2.goto('/analytics', { waitUntil: 'domcontentloaded' });
    await page2.waitForSelector('[data-testid="route-skeleton-fallback"]');
    await page2.waitForSelector('[data-testid="route-progress-bar"]', { timeout: 1500 });
    await page2.screenshot({ path: path.join(SCREENSHOT_DIR, 'route-skeleton-light-mobile.png') });

    await page2.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await page2.setViewportSize({ width: 1280, height: 800 });
    await page2.waitForTimeout(100);
    await page2.screenshot({ path: path.join(SCREENSHOT_DIR, 'route-skeleton-dark-desktop.png') });
    await page2.unrouteAll({ behavior: 'ignoreErrors' });
    await ctx2.close();
  });

  test('scrolls /roadmap/a2z and /roadmap at 390x844 under 4x CPU slowdown in Full and Lite with fast row ticks', async ({
    page,
    context,
  }) => {
    test.setTimeout(120000);
    await installPerfMocks(page, { animationLevel: 'full', theme: 'light' });
    await page.setViewportSize({ width: 390, height: 844 });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    for (const mode of ['full', 'lite'] as const) {
      await page.goto('/roadmap/a2z', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="a2z-header-card"]');
      await page.waitForSelector('[data-a2z-row="true"]');
      await page.evaluate((m) => {
        window.localStorage.setItem('ai-roadmap-animation-pref', m);
        window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
      }, mode);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.getAttribute('data-fun-level')))
        .toBe(mode);

      const overflowA2z = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflowA2z, `Horizontal overflow on /roadmap/a2z in ${mode}`).toBe(false);

      // 5s continuous scroll measurement
      const scrollStats = await page.evaluate(async () => {
        const frames: number[] = [];
        let last = performance.now();
        let rafId = 0;
        const step = (now: number) => {
          frames.push(now - last);
          last = now;
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);

        for (let i = 0; i < 20; i += 1) {
          window.scrollBy(0, 140);
          await new Promise((r) => setTimeout(r, 250));
        }
        cancelAnimationFrame(rafId);
        const dt = frames.slice(1).reduce((a, b) => a + b, 0);
        const fps = dt > 0 && frames.length > 1 ? Math.round(((frames.length - 1) * 1000) / dt) : 60;
        return { fps, frames: frames.length };
      });
      console.log(`[P3_SCROLL_A2Z_${mode.toUpperCase()}]`, JSON.stringify(scrollStats));
      expect(scrollStats.fps).toBeGreaterThanOrEqual(mode === 'full' ? 28 : 25);

      if (mode === 'full') {
        // Test 10x row ticks < 100ms avg
        const expandBtn = page.locator('[data-testid^="a2z-group-toggle-"]').first();
        if ((await expandBtn.getAttribute('aria-expanded')) === 'false') {
          await expandBtn.click();
        }
        const tickCount = Math.min(10, await page.locator('[data-a2z-row="true"] input[type="checkbox"]').count());
        const times: number[] = [];
        for (let i = 0; i < tickCount; i += 1) {
          const ms = await page.evaluate((idx) => {
            const el = document.querySelectorAll<HTMLInputElement>('[data-a2z-row="true"] input[type="checkbox"]')[idx];
            if (!el) return 0;
            const t0 = performance.now();
            el.click();
            return performance.now() - t0;
          }, i);
          times.push(ms);
          await page.waitForTimeout(20);
        }
        const avgMs = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
        console.log('[P3_TICKS_AVG_MS]', avgMs.toFixed(1));
        expect(avgMs).toBeLessThan(100);
      }

      // Check /roadmap scroll too (allow WebGL / Three.js scene idle mount to finish first on dev 4x CPU)
      await page.goto('/roadmap', { waitUntil: 'load' });
      await page.waitForSelector('h1');
      await page.waitForTimeout(1300);
      const roadmapScroll = await page.evaluate(async () => {
        const frames: number[] = [];
        let last = performance.now();
        let rafId = 0;
        const step = (now: number) => {
          frames.push(now - last);
          last = now;
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
        for (let i = 0; i < 18; i += 1) {
          window.scrollBy(0, 140);
          await new Promise((r) => setTimeout(r, 200));
        }
        cancelAnimationFrame(rafId);
        const dt = frames.slice(1).reduce((a, b) => a + b, 0);
        return dt > 0 && frames.length > 1 ? Math.round(((frames.length - 1) * 1000) / dt) : 60;
      });
      console.log(`[P3_SCROLL_ROADMAP_${mode.toUpperCase()}]`, roadmapScroll);
      expect(roadmapScroll).toBeGreaterThanOrEqual(25);
    }
  });

  test('passes 50-navigation leak audit without unbounded listeners, timers, observers, or ScrollTriggers', async ({
    page,
  }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await installPerfMocks(page, { animationLevel: 'full', theme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="desktop-topbar"]');

    const navOrder = ['/roadmap', '/dsa', '/projects', '/analytics', '/roadmap', '/'] as const;
    for (let i = 0; i < 50; i += 1) {
      const target = navOrder[i % navOrder.length];
      await page.locator(`[data-testid="topnav-primary-links"] a[href="${target}"]`).first().click();
      if (i % 5 === 0) {
        await page.waitForTimeout(35);
      }
    }
    await page.waitForTimeout(250);

    const leakDiag = await page.evaluate(async () => {
      const { getSchedulerTelemetry } = await import('/src/lib/scheduler.ts');
      const { getObserverTelemetry, getRafLoopCount } = await import('/src/motion/hooks.ts');
      const { getLoadedScrollTrigger } = await import('/src/motion/gsapLoader.ts');
      const st = getLoadedScrollTrigger();
      return {
        scheduler: getSchedulerTelemetry(),
        observers: getObserverTelemetry(),
        rafLoops: getRafLoopCount(),
        scrollTriggers: st ? st.getAll().length : 0,
      };
    });

    console.log('[P3_50_NAV_LEAK_DIAG]', JSON.stringify(leakDiag));
    expect(errors).toEqual([]);
    expect(leakDiag.scheduler.activeIntervals).toBeLessThanOrEqual(1);
    expect(leakDiag.observers.poolBuckets).toBeLessThanOrEqual(6);
    expect(leakDiag.scrollTriggers).toBe(0);
  });
});
