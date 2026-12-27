// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-D2ODRY3TD5
import { expect, test, type Page } from '@playwright/test';

async function installPerfMocks(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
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
  });

  await page.route('**/src/hooks/useRoadmapData.ts*', async (route) => {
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
  });

  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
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
  });

  await page.addInitScript(() => {
    const TODAY = new Date().toISOString().slice(0, 10);
    const mockUser = {
      uid: 'perf-user',
      email: 'perf@example.com',
      displayName: 'Perf Tester',
    };
    const mockProfile = {
      uid: 'perf-user',
      displayName: 'Perf Tester',
      email: 'perf@example.com',
      startDate: TODAY,
      dailyTargetHours: 3.5,
      theme: 'light',
      roadmapVersion: 2,
      animationLevel: 'full',
      lastBriefingDate: TODAY,
      showDailyBriefing: false,
    };

    const w = window as unknown as Record<string, unknown>;
    w.__perfMockAuth = () => ({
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

    // Observe Long Tasks globally
    const longTasks: Array<{ startTime: number; duration: number }> = [];
    w.__perfLongTasks = longTasks;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const po = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            longTasks.push({ startTime: entry.startTime, duration: entry.duration });
          }
        });
        po.observe({ entryTypes: ['longtask'] });
      } catch {
        // Ignore if unsupported
      }
    }
  });
}

async function measureScrollAndLongTasks(page: Page) {
  return page.evaluate(async () => {
    const w = window as unknown as { __perfLongTasks?: Array<{ startTime: number; duration: number }> };
    const beforeLtCount = w.__perfLongTasks?.length ?? 0;
    const frames: number[] = [];
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    for (let i = 0; i < 6; i += 1) {
      window.scrollBy(0, 320);
      await new Promise((r) => setTimeout(r, 120));
    }
    cancelAnimationFrame(rafId);

    const newLts = (w.__perfLongTasks ?? []).slice(beforeLtCount);
    const totalDt = frames.slice(1).reduce((a, b) => a + b, 0);
    const avgFps = frames.length > 1 && totalDt > 0 ? Math.round(((frames.length - 1) * 1000) / totalDt) : 60;
    return {
      avgFps,
      longTaskCount: newLts.length,
      maxLongTaskMs: newLts.reduce((m, e) => Math.max(m, e.duration), 0),
    };
  });
}

test.describe('Task S4 Performance Profiling & Regression Smoke', () => {
  test('profiles /roadmap/a2z, /, and /week/1 on 390x844 under 4x CPU throttling', async ({
    page,
    context,
  }) => {
    test.setTimeout(120000);
    await installPerfMocks(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    // 1. /roadmap/a2z
    const a2zStart = Date.now();
    await page.goto('/roadmap/a2z', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="a2z-header-card"]');
    const a2zOpenMs = Date.now() - a2zStart;

    const initialRowCount = await page.locator('[data-a2z-row="true"]').count();
    const a2zScroll = await measureScrollAndLongTasks(page);
    console.log('[PERF_STAGE_A2Z_OPEN]', JSON.stringify({ a2zOpenMs, initialRowCount, a2zScroll }));

    // Ensure first section group is expanded before ticking rows
    const expandBtn = page.locator('[data-testid^="a2z-group-toggle-"]').first();
    if ((await expandBtn.getAttribute('aria-expanded')) === 'false') {
      await expandBtn.click();
    }

    const rowCheckboxes = page.locator('[data-a2z-row="true"] input[type="checkbox"]');
    const tickCount = Math.min(10, await rowCheckboxes.count());
    const tickDurations: number[] = [];
    for (let i = 0; i < tickCount; i += 1) {
      const ms = await page.evaluate((idx) => {
        const inputs = document.querySelectorAll<HTMLInputElement>('[data-a2z-row="true"] input[type="checkbox"]');
        const el = inputs[idx];
        if (!el) return -1;
        const t0 = performance.now();
        el.click();
        return Math.round(performance.now() - t0);
      }, i);
      tickDurations.push(ms);
      await page.waitForTimeout(30);
    }
    console.log('[PERF_STAGE_TICKS]', JSON.stringify({ tickCount, tickDurations }));

    const allA2zLongTasks = await page.evaluate(
      () => (window as unknown as { __perfLongTasks?: Array<{ duration: number }> }).__perfLongTasks ?? []
    );

    // 2. Dashboard
    const dashBefore = allA2zLongTasks.length;
    const dashStart = Date.now();
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="smart-today-section"]');
    const dashOpenMs = Date.now() - dashStart;
    const dashScroll = await measureScrollAndLongTasks(page);

    // 3. Week 1
    const wkStart = Date.now();
    await page.goto('/week/1', { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="week-a2z-card"]');
    const wkOpenMs = Date.now() - wkStart;
    const wkScroll = await measureScrollAndLongTasks(page);

    const report = {
      a2zOpenMs,
      initialRowCount,
      a2zScroll,
      tickCount,
      avgTickMs:
        tickDurations.length > 0
          ? Math.round(tickDurations.reduce((a, b) => a + b, 0) / tickDurations.length)
          : 0,
      maxTickMs: Math.max(0, ...tickDurations),
      a2zTotalLongTasks: dashBefore,
      dashOpenMs,
      dashScroll,
      wkOpenMs,
      wkScroll,
    };
    console.log('[PERF_REPORT]', JSON.stringify(report, null, 2));
    expect(report.a2zOpenMs).toBeGreaterThan(0);
    expect(report.initialRowCount).toBeLessThanOrEqual(30);
    expect(report.avgTickMs).toBeLessThanOrEqual(150);
    expect(report.a2zScroll.avgFps).toBeGreaterThanOrEqual(30);
  });
});
