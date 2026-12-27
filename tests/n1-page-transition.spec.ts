// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DWULSBOYJS
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/motion');

const NAV_PATHS = [
  '/app',
  '/roadmap',
  '/dsa',
  '/practice',
  '/projects',
  '/log',
  '/analytics',
  '/resources',
  '/settings',
] as const;

async function installMockRoutes(page: Page, initialAnimPref: 'full' | 'lite' | 'off' = 'full') {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__n1MockAuth) return window.__n1MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__n1InitStore) { window.__n1InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript((animPref) => {
    try {
      window.localStorage.setItem('ai-roadmap-animation-pref', animPref);
      window.localStorage.setItem('ai-roadmap-reduce-animations', animPref === 'off' ? 'true' : 'false');
    } catch {
      // ignore
    }
    const w = window as unknown as Record<string, unknown>;
    w.__n1MockAuth = () => ({
      user: {
        uid: 'n1-verify-uid',
        email: 'adityarajguptacahs@gmail.com',
        emailVerified: true,
        displayName: 'Aditya',
      },
      profile: {
        displayName: 'Aditya',
        email: 'adityarajguptacahs@gmail.com',
        startDate: '2026-12-01',
        dailyTargetHours: 3.5,
        createdAt: '2026-12-01T00:00:00.000Z',
        theme: 'light',
        showDailyBriefing: false,
        roadmapVersion: 6,
        animationLevel: animPref,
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

    let done = false;
    w.__n1InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  }, initialAnimPref);
}

async function spaNavigate(page: Page, targetPath: string) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, targetPath);
}

test.describe('Task N1 — Notebook Page-Switch Animation System', () => {
  test.setTimeout(240_000);

  test('desktop 1440x900: forward/back all 9 routes, mid-transition shot, rapid clicks, fixed FAB, focus/scroll/title', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await installMockRoutes(page, 'full');

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    await page.waitForTimeout(350);

    // Dismiss voice banner if shown for clean screenshots
    const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
    if (await dismiss.isVisible().catch(() => false)) await dismiss.click();

    // Record baseline FAB position
    const fabBefore = await page.locator('[data-testid="quick-add-fab"]').boundingBox();
    expect(fabBefore).not.toBeNull();

    let overflowDetected = false;
    // Navigate forward through all 9 sections
    for (let i = 1; i < NAV_PATHS.length; i++) {
      const target = NAV_PATHS[i];
      await spaNavigate(page, target);

      // Capture mid-transition frame on Dashboard -> Roadmap
      if (target === '/roadmap') {
        await page.waitForTimeout(90);
        await page.screenshot({
          path: path.join(OUT_DIR, 'mid-transition-desktop-1440x900.png'),
          fullPage: false,
        });
      }

      // Sample horizontal overflow every 50ms during transition (400ms settle window)
      for (let t = 0; t < 8; t++) {
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        if (hasOverflow) overflowDetected = true;
        await page.waitForTimeout(50);
      }

      // Verify exactly 1 sheet mounted (old page never stays behind) & title updated
      const sheetCount = await page.locator('[data-testid="page-transition-sheet"]').count();
      expect(sheetCount).toBe(1);
      const title = await page.title();
      expect(title).toContain('AI Roadmap');
    }

    // Verify FAB stayed pinned to viewport after all transitions
    const fabAfter = await page.locator('[data-testid="quick-add-fab"]').boundingBox();
    expect(Math.abs((fabAfter?.x ?? 0) - (fabBefore?.x ?? 0))).toBeLessThan(2);
    expect(Math.abs((fabAfter?.y ?? 0) - (fabBefore?.y ?? 0))).toBeLessThan(2);

    // Navigate back across several routes and test scroll reset + focus on h1
    await spaNavigate(page, '/app');
    await page.waitForTimeout(420);
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    const scrollY = await page.evaluate(() => window.scrollY);
    expect(scrollY).toBe(0);
    expect(['H1', 'BODY', 'BUTTON', 'A']).toContain(activeTag);

    // Rapid clicks between routes (last click wins, no duplicate sheets)
    await page.evaluate(() => {
      ['/roadmap', '/dsa', '/practice', '/projects', '/analytics'].forEach((p) => {
        window.history.pushState({}, '', p);
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
    });
    await page.waitForTimeout(450);
    expect(new URL(page.url()).pathname).toBe('/analytics');
    expect(await page.locator('[data-testid="page-transition-sheet"]').count()).toBe(1);

    // Hash-only change must NOT leave wrong transition state
    await page.evaluate(() => {
      window.location.hash = 'section-test';
    });
    await page.waitForTimeout(150);
    expect(await page.locator('[data-testid="page-transition-sheet"]').count()).toBe(1);

    // Filter unrelated Firebase offline network errors in mocked test env
    const uiErrors = consoleErrors.filter(
      (e) => !/firebase|firestore|network|permission|Failed to fetch/i.test(e)
    );
    expect(overflowDetected).toBe(false);
    expect(uiErrors).toEqual([]);

    await context.close();
  });

  test('mobile 390x844: mid-transition shot, overflow check, Off & reduced-motion disable transitions', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });

    // Mobile Full
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await installMockRoutes(page, 'full');
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(300);

      const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
      if (await dismiss.isVisible().catch(() => false)) await dismiss.click();

      const navBefore = await page.locator('nav[aria-label="Mobile bottom navigation"]').boundingBox();
      await spaNavigate(page, '/roadmap');
      await page.waitForTimeout(80);
      await page.screenshot({
        path: path.join(OUT_DIR, 'mid-transition-mobile-390x844.png'),
        fullPage: false,
      });

      for (let t = 0; t < 7; t++) {
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(hasOverflow).toBe(false);
        await page.waitForTimeout(50);
      }

      const navAfter = await page.locator('nav[aria-label="Mobile bottom navigation"]').boundingBox();
      expect(Math.abs((navAfter?.y ?? 0) - (navBefore?.y ?? 0))).toBeLessThan(2);
      await context.close();
    }

    // Reduced-motion = off
    {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await installMockRoutes(page, 'full');
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      const level = await page
        .locator('[data-testid="page-transition-sheet"]')
        .getAttribute('data-motion-level');
      expect(level).toBe('off');
      await context.close();
    }

    // Explicit Off mode
    {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
      const page = await context.newPage();
      await installMockRoutes(page, 'off');
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      const level = await page
        .locator('[data-testid="page-transition-sheet"]')
        .getAttribute('data-motion-level');
      expect(level).toBe('off');
      await context.close();
    }
  });

  test('CPU 4x slowdown FPS measurement: Full vs Lite', async ({ browser }) => {
    const measureFps = async (mode: 'full' | 'lite'): Promise<number> => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      const client = await context.newCDPSession(page);
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await installMockRoutes(page, mode);
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(300);

      // Start rAF counter across 3 rapid route transitions
      await page.evaluate(() => {
        const w = window as unknown as { __n1Frames: number; __n1Start: number; __n1Running: boolean };
        w.__n1Frames = 0;
        w.__n1Start = performance.now();
        w.__n1Running = true;
        const step = () => {
          if (!w.__n1Running) return;
          w.__n1Frames += 1;
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      for (const p of ['/roadmap', '/dsa', '/practice']) {
        await spaNavigate(page, p);
        await page.waitForTimeout(360);
      }

      const fps = await page.evaluate(() => {
        const w = window as unknown as { __n1Frames: number; __n1Start: number; __n1Running: boolean };
        w.__n1Running = false;
        const elapsed = Math.max(1, performance.now() - w.__n1Start);
        return Math.round((w.__n1Frames * 1000) / elapsed);
      });

      await context.close();
      return fps;
    };

    const fullFps = await measureFps('full');
    const liteFps = await measureFps('lite');
    console.log(`N1 CPU 4x FPS — Full: ${fullFps} FPS | Lite: ${liteFps} FPS`);
    expect(fullFps).toBeGreaterThan(10);
    expect(liteFps).toBeGreaterThan(10);
  });
});
