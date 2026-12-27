// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JDBV425UZE
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/d2');

const ROUTES = [
  { path: '/app', slug: 'dashboard' },
  { path: '/roadmap', slug: 'roadmap' },
  { path: '/roadmap/a2z', slug: 'a2z' },
  { path: '/month/1', slug: 'month1' },
  { path: '/week/1', slug: 'week1' },
] as const;

const VIEWPORTS = [
  { width: 1440, height: 900, tag: '1440x900' },
  { width: 1280, height: 800, tag: '1280x800' },
  { width: 1024, height: 768, tag: '1024x768' },
  { width: 768, height: 1024, tag: '768x1024' },
  { width: 390, height: 844, tag: '390x844' },
  { width: 360, height: 800, tag: '360x800' },
] as const;

async function installMockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__d2MockAuth) return window.__d2MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__d2InitStore) { window.__d2InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__d2MockAuth = () => ({
      user: {
        uid: 'd2-verify-uid',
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
    w.__d2InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

test.describe('D2 Notebook Pages Verification', () => {
  test.setTimeout(240_000);

  test('verifies Dashboard, Roadmap, A2Z, Month, Week across 6 viewports and captures screenshots', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const issues: string[] = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await installMockRoutes(page);

      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#main-content', { timeout: 20_000 });
      await page.waitForTimeout(350);

      for (const route of ROUTES) {
        if (new URL(page.url()).pathname !== route.path) {
          await page.evaluate((target) => {
            window.history.pushState({}, '', target);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, route.path);
          await page.waitForTimeout(450);
          await page.waitForSelector('#main-content', { timeout: 15_000 });
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        if (overflow) {
          issues.push(`${vp.tag} ${route.path}: horizontal overflow`);
        }

        if (
          vp.tag === '1440x900' ||
          vp.tag === '390x844' ||
          (vp.tag === '1024x768' && (route.slug === 'dashboard' || route.slug === 'roadmap')) ||
          (vp.tag === '768x1024' && route.slug === 'dashboard') ||
          (vp.tag === '360x800' && (route.slug === 'dashboard' || route.slug === 'roadmap'))
        ) {
          await page.screenshot({
            path: path.join(OUT_DIR, `${route.slug}-${vp.tag}.png`),
            fullPage: false,
          });
        }
      }

      // Capture Focus Mode & Dark Mode on 1440x900
      if (vp.tag === '1440x900') {
        await page.evaluate(() => {
          window.history.pushState({}, '', '/app');
          window.dispatchEvent(new PopStateEvent('popstate'));
        });
        await page.waitForTimeout(350);
        const startFocus = page.getByTestId('today-start-focus-btn');
        if (await startFocus.isVisible()) {
          await startFocus.click();
          await page.waitForTimeout(300);
          await page.screenshot({
            path: path.join(OUT_DIR, 'focus-mode-1440x900.png'),
            fullPage: false,
          });
          await page.getByTestId('focus-close-btn').click();
          await page.waitForTimeout(200);
        }

        await page.evaluate(() => document.documentElement.classList.add('dark'));
        await page.waitForTimeout(250);
        await page.screenshot({
          path: path.join(OUT_DIR, 'dashboard-dark-1440x900.png'),
          fullPage: false,
        });
      }

      await context.close();
    }

    expect(issues, `Overflow issues:\n${issues.join('\n')}`).toEqual([]);
  });
});
