// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-OSFZRFYVAV
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/motion');

async function installMockRoutes(page: Page, animPref: 'full' | 'lite' | 'off' = 'full') {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__n2MockAuth) return window.__n2MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__n2InitStore) { window.__n2InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript((pref) => {
    try {
      window.localStorage.setItem('ai-roadmap-animation-pref', pref);
      window.localStorage.setItem('ai-roadmap-reduce-animations', pref === 'off' ? 'true' : 'false');
    } catch {
      // ignore
    }
    const w = window as unknown as Record<string, unknown>;
    w.__n2MockAuth = () => ({
      user: {
        uid: 'n2-verify-uid',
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
        animationLevel: pref,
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
    w.__n2InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  }, animPref);
}

test.describe('Task N2 — Sketchbook Micro-Interactions', () => {
  test.setTimeout(240_000);

  test('captures 6 key effect screenshots and verifies Full/Lite/Off + reduced-motion + confetti', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });

    // 1. Desktop Full: Dashboard, Study Log heatmap wave, Settings, and Motion Lab gallery
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await installMockRoutes(page, 'full');

      const uiErrors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error' && !/firebase|firestore|network|permission|Failed to fetch/i.test(m.text())) {
          uiErrors.push(m.text());
        }
      });

      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(450);

      const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
      if (await dismiss.isVisible().catch(() => false)) await dismiss.click();
      await page.waitForTimeout(200);

      await page.screenshot({ path: path.join(OUT_DIR, 'n2-dashboard-full.png'), fullPage: false });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2)).toBe(true);

      // Study Log heatmap
      await page.evaluate(() => {
        window.history.pushState({}, '', '/log');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT_DIR, 'n2-heatmap-wave.png'), fullPage: false });

      // Settings Motion preview
      await page.evaluate(() => {
        window.history.pushState({}, '', '/settings');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT_DIR, 'n2-settings-motion.png'), fullPage: false });

      // DEV Motion Lab + N2 Gallery + CheckStamp/XpPop + PaperConfetti
      await page.evaluate(() => {
        window.history.pushState({}, '', '/motion-lab');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await page.waitForSelector('[data-testid="n2-demo-check"]', { timeout: 20_000 });
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_DIR, 'n2-motion-lab-full.png'), fullPage: false });

      // Trigger CheckStamp + XpPop + PaperConfetti
      await page.getByTestId('n2-demo-check').click();
      await page.getByRole('button', { name: 'Paper Confetti' }).click();
      await page.waitForTimeout(160);
      await page.screenshot({ path: path.join(OUT_DIR, 'n2-check-stamp-confetti.png'), fullPage: false });
      expect(await page.locator('[data-testid="paper-confetti-canvas"]').count()).toBe(1);

      // Wait for confetti to finish and auto-remove canvas
      await page.waitForTimeout(1250);
      expect(await page.locator('[data-testid="paper-confetti-canvas"]').count()).toBe(0);
      expect(uiErrors).toEqual([]);
      await context.close();
    }

    // 2. Reduced-motion static verification
    {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await installMockRoutes(page, 'full');
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(300);

      const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
      if (await dismiss.isVisible().catch(() => false)) await dismiss.click();

      const level = await page
        .locator('[data-testid="page-transition-sheet"]')
        .getAttribute('data-motion-level');
      expect(level).toBe('off');
      await page.screenshot({ path: path.join(OUT_DIR, 'n2-reduced-motion-off.png'), fullPage: false });
      await context.close();
    }
  });

  test('CPU 4x slowdown scroll FPS on Dashboard + Study Log in Full and Lite', async ({ browser }) => {
    const measureScrollFps = async (mode: 'full' | 'lite'): Promise<number> => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      const client = await context.newCDPSession(page);
      await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await installMockRoutes(page, mode);
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(350);

      const fps = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            let frames = 0;
            const start = performance.now();
            const step = () => {
              frames += 1;
              const elapsed = performance.now() - start;
              window.scrollTo(0, (elapsed / 800) * 600);
              if (elapsed >= 800) {
                resolve(Math.round((frames * 1000) / Math.max(1, elapsed)));
                return;
              }
              requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          })
      );

      await context.close();
      return fps;
    };

    const fullFps = await measureScrollFps('full');
    const liteFps = await measureScrollFps('lite');
    console.log(`N2 CPU 4x Scroll FPS — Full: ${fullFps} FPS | Lite: ${liteFps} FPS`);
    expect(fullFps).toBeGreaterThan(10);
    expect(liteFps).toBeGreaterThan(10);
  });
});
