// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CMF6YKSXKF
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/d1');

const ROUTES = [
  { path: '/app', slug: 'dashboard' },
  { path: '/roadmap', slug: 'roadmap' },
  { path: '/dsa', slug: 'dsa' },
  { path: '/practice', slug: 'practice' },
  { path: '/projects', slug: 'projects' },
  { path: '/log', slug: 'log' },
  { path: '/analytics', slug: 'analytics' },
  { path: '/resources', slug: 'resources' },
  { path: '/settings', slug: 'settings' },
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
  if (typeof window !== 'undefined' && window.__d1MockAuth) return window.__d1MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__d1InitStore) { window.__d1InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__d1MockAuth = () => ({
      user: {
        uid: 'd1-verify-uid',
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
    w.__d1InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

test.describe('D1 Notebook Shell Verification', () => {
  test.setTimeout(240_000);

  test('all 9 routes across 6 viewports have no horizontal overflow and save screenshots', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });

    const issues: string[] = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await installMockRoutes(page);

      // Load shell once per viewport, then navigate client-side for speed
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#main-content', { timeout: 20_000 });
      await page.waitForTimeout(300);

      for (const route of ROUTES) {
        if (new URL(page.url()).pathname !== route.path) {
          await page.evaluate((target) => {
            window.history.pushState({}, '', target);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, route.path);
          await page.waitForTimeout(400);
          await page.waitForSelector('#main-content', { timeout: 15_000 });
        }

        const audit = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
          const header = document.querySelector('header');
          const bottomNav = document.querySelector('nav[aria-label="Mobile bottom navigation"]');
          const fab = document.querySelector('[data-testid="quick-add-fab"]');

          const overlaps = (a: Element | null, b: Element | null): boolean => {
            if (!a || !b) return false;
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            if (ra.width === 0 || ra.height === 0 || rb.width === 0 || rb.height === 0) return false;
            const sa = window.getComputedStyle(a);
            const sb = window.getComputedStyle(b);
            if (sa.display === 'none' || sb.display === 'none') return false;
            return (
              Math.min(ra.right, rb.right) > Math.max(ra.left, rb.left) + 1 &&
              Math.min(ra.bottom, rb.bottom) > Math.max(ra.top, rb.top) + 1
            );
          };

          const headerVsBottom = overlaps(header, bottomNav);
          const fabVsBottom = overlaps(fab, bottomNav);
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            overflow,
            headerVsBottom,
            fabVsBottom,
          };
        });

        if (audit.overflow) {
          issues.push(`${vp.tag} ${route.path}: horizontal overflow (${audit.scrollWidth} > ${audit.innerWidth})`);
        }
        if (audit.headerVsBottom) {
          issues.push(`${vp.tag} ${route.path}: header overlaps bottom nav`);
        }
        if (audit.fabVsBottom) {
          issues.push(`${vp.tag} ${route.path}: FAB overlaps bottom nav`);
        }

        // Save key screenshots for visual inspection
        if (
          (vp.tag === '1440x900' && (route.slug === 'dashboard' || route.slug === 'roadmap' || route.slug === 'settings')) ||
          (vp.tag === '1280x800' && route.slug === 'dashboard') ||
          (vp.tag === '1024x768' && route.slug === 'dashboard') ||
          (vp.tag === '768x1024' && route.slug === 'dashboard') ||
          (vp.tag === '390x844' && (route.slug === 'dashboard' || route.slug === 'roadmap')) ||
          (vp.tag === '360x800' && route.slug === 'dashboard')
        ) {
          await page.screenshot({
            path: path.join(OUT_DIR, `${route.slug}-${vp.tag}.png`),
            fullPage: false,
          });
        }
      }

      // Dark mode snapshot on desktop dashboard
      if (vp.tag === '1440x900') {
        await page.evaluate(() => {
          window.history.pushState({}, '', '/app');
          window.dispatchEvent(new PopStateEvent('popstate'));
          document.documentElement.classList.add('dark');
        });
        await page.waitForTimeout(350);
        await page.screenshot({
          path: path.join(OUT_DIR, 'dashboard-dark-1440x900.png'),
          fullPage: false,
        });
      }

      await context.close();
    }

    // DEV styleguide screenshot
    const sgCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const sgPage = await sgCtx.newPage();
    await sgPage.goto('/styleguide', { waitUntil: 'domcontentloaded' });
    await sgPage.waitForSelector('h1', { timeout: 15_000 });
    await sgPage.waitForTimeout(350);
    await sgPage.screenshot({
      path: path.join(OUT_DIR, 'styleguide-1440x900.png'),
      fullPage: true,
    });
    await sgCtx.close();

    expect(issues, `Layout issues found:\n${issues.join('\n')}`).toEqual([]);
  });
});
