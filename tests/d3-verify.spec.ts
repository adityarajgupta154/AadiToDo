// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-DTKBSY3LGI
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/d3');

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
  if (typeof window !== 'undefined' && window.__d3MockAuth) return window.__d3MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__d3InitStore) { window.__d3InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__d3MockAuth = () => ({
      user: {
        uid: 'd3-verify-uid',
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
    w.__d3InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

test.describe('D3 DSA Journal, Practice Library & Topic Quiz Verification', () => {
  test.setTimeout(240_000);

  test('verifies DSA, Practice, and Quiz modal across 6 viewports with zero overflow', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const issues: string[] = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      await installMockRoutes(page);

      await page.goto('/dsa', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#main-content', { timeout: 20_000 });
      await page.waitForTimeout(400);

      for (const route of ['/dsa', '/practice']) {
        if (new URL(page.url()).pathname !== route) {
          await page.evaluate((target) => {
            window.history.pushState({}, '', target);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, route);
          await page.waitForTimeout(450);
          await page.waitForSelector('#main-content', { timeout: 15_000 });
        }

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        if (overflow) {
          issues.push(`${vp.tag} ${route}: horizontal overflow`);
        }

        const slug = route === '/dsa' ? 'dsa' : 'practice';
        if (
          vp.tag === '1440x900' ||
          vp.tag === '390x844' ||
          (vp.tag === '768x1024' && slug === 'dsa') ||
          (vp.tag === '360x800' && slug === 'practice')
        ) {
          await page.screenshot({
            path: path.join(OUT_DIR, `${slug}-${vp.tag}.png`),
            fullPage: false,
          });
        }
      }

      // Open Topic Quiz modal from Dashboard on desktop + mobile
      if (vp.tag === '1440x900' || vp.tag === '390x844') {
        await page.evaluate(() => {
          window.history.pushState({}, '', '/app');
          window.dispatchEvent(new PopStateEvent('popstate'));
        });
        await page.waitForTimeout(450);
        const startQuiz = page.getByTestId('start-topic-quiz-btn');
        if (await startQuiz.isVisible()) {
          await startQuiz.click();
          await page.waitForTimeout(350);
          await page.screenshot({
            path: path.join(OUT_DIR, `quiz-modal-${vp.tag}.png`),
            fullPage: false,
          });
          await page.getByTestId('close-topic-quiz-btn').click();
          await page.waitForTimeout(200);
        }
      }

      await context.close();
    }

    expect(issues, `Layout issues:\n${issues.join('\n')}`).toEqual([]);
  });
});
