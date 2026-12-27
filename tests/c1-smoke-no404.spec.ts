// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-O5PJY2WSQW
import { expect, test, type Page } from '@playwright/test';

const ROUTES = [
  '/login',
  '/app',
  '/roadmap',
  '/roadmap/a2z',
  '/week/1',
  '/dsa',
  '/practice',
  '/projects',
  '/log',
  '/analytics',
  '/resources',
  '/settings',
  '/developed',
] as const;

async function installMockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__c1MockAuth) return window.__c1MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__c1InitStore) { window.__c1InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__c1MockAuth = () => ({
      user: {
        uid: 'c1-verify-uid',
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
    w.__c1InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

test('C1 Smoke & Zero-404 Asset Audit across all 12 routes', async ({ browser }) => {
  test.setTimeout(180_000);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await installMockRoutes(page);

  const failed404: string[] = [];
  const uiErrors: string[] = [];

  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith('http://127.0.0.1:4179') && res.status() >= 400) {
      failed404.push(`${res.status()} ${url}`);
    }
  });
  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      !/firebase|firestore|network|permission|Failed to fetch/i.test(msg.text())
    ) {
      uiErrors.push(msg.text());
    }
  });

  await page.goto('/app', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#main-content', { timeout: 20_000 });
  await page.waitForTimeout(300);

  for (const r of ROUTES) {
    await page.evaluate((target) => {
      window.history.pushState({}, '', target);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, r);
    await page.waitForTimeout(350);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow, `Overflow on ${r}`).toBe(false);
  }

  expect(failed404, `Failed local asset requests`).toEqual([]);
  expect(uiErrors, `UI console errors`).toEqual([]);
  await context.close();
});
