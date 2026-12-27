// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-EY2BARAYMR
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/d6');

const ROUTES = [
  { path: '/app', slug: 'dashboard' },
  { path: '/roadmap', slug: 'roadmap' },
  { path: '/roadmap/a2z', slug: 'a2z' },
  { path: '/week/1', slug: 'week1' },
  { path: '/dsa', slug: 'dsa' },
  { path: '/practice', slug: 'practice' },
  { path: '/projects', slug: 'projects' },
  { path: '/log', slug: 'log' },
  { path: '/analytics', slug: 'analytics' },
  { path: '/resources', slug: 'resources' },
  { path: '/settings', slug: 'settings' },
] as const;

const VIEWPORTS = [
  { width: 320, height: 640, tag: '320x640' },
  { width: 360, height: 800, tag: '360x800' },
  { width: 390, height: 844, tag: '390x844' },
  { width: 430, height: 932, tag: '430x932' },
  { width: 768, height: 1024, tag: '768x1024' },
  { width: 844, height: 390, tag: '844x390-land' },
] as const;

async function installMockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__d6MockAuth) return window.__d6MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__d6InitStore) { window.__d6InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__d6MockAuth = () => ({
      user: {
        uid: 'd6-verify-uid',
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
    w.__d6InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

test.describe('D6 Mobile & PWA Responsive Audit', () => {
  test.setTimeout(300_000);

  test('audits all 11 routes at 320, 360, 390, 430, 768, and 844x390 landscape', async ({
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
          await page.waitForTimeout(380);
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
            return (
              Math.min(ra.right, rb.right) > Math.max(ra.left, rb.left) + 1 &&
              Math.min(ra.bottom, rb.bottom) > Math.max(ra.top, rb.top) + 1
            );
          };

          // Check mobile shell touch targets (>= 44px height)
          const smallTargets: string[] = [];
          const navItems = document.querySelectorAll('nav[aria-label="Mobile bottom navigation"] a, nav[aria-label="Mobile bottom navigation"] button, header button[aria-label]');
          navItems.forEach((el) => {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && (r.width < 43 || r.height < 43)) {
              smallTargets.push(`${el.getAttribute('aria-label') || el.textContent?.trim()}: ${Math.round(r.width)}x${Math.round(r.height)}`);
            }
          });

          return {
            overflow,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            fabVsBottom: overlaps(fab, bottomNav),
            headerVsBottom: overlaps(header, bottomNav),
            smallTargets,
          };
        });

        if (audit.overflow) {
          issues.push(`${vp.tag} ${route.path}: overflow (${audit.scrollWidth} > ${audit.innerWidth})`);
        }
        if (audit.fabVsBottom) {
          issues.push(`${vp.tag} ${route.path}: FAB overlaps bottom nav`);
        }
        if (audit.headerVsBottom) {
          issues.push(`${vp.tag} ${route.path}: header overlaps bottom nav`);
        }
        if (audit.smallTargets.length > 0) {
          issues.push(`${vp.tag} ${route.path}: small shell tap targets -> ${audit.smallTargets.join(', ')}`);
        }

        if (
          (vp.tag === '320x640' && (route.slug === 'dashboard' || route.slug === 'roadmap')) ||
          (vp.tag === '390x844' &&
            (route.slug === 'dashboard' ||
              route.slug === 'dsa' ||
              route.slug === 'settings' ||
              route.slug === 'a2z' ||
              route.slug === 'practice' ||
              route.slug === 'analytics')) ||
          (vp.tag === '844x390-land' && route.slug === 'dashboard')
        ) {
          await page.screenshot({
            path: path.join(OUT_DIR, `${route.slug}-${vp.tag}.png`),
            fullPage: false,
          });
        }
      }

      // Open Mobile "More Menu" sheet at 390x844
      if (vp.tag === '390x844') {
        await page.getByRole('button', { name: 'More' }).click();
        await page.waitForTimeout(250);
        await page.screenshot({
          path: path.join(OUT_DIR, 'more-menu-390x844.png'),
          fullPage: false,
        });
      }

      await context.close();
    }

    expect(issues, `D6 Mobile Audit issues:\n${issues.join('\n')}`).toEqual([]);
  });
});
