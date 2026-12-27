// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QQCEY3EGJR
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/js-removed');

async function installR1MockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__r1MockAuth) {
    return window.__r1MockAuth();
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
    body = body.replace(
      /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__r1SeedStore) { window.__r1SeedStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const TODAY = new Date().toISOString().slice(0, 10);
    const w = window as unknown as Record<string, unknown>;
    w.__r1MockAuth = () => ({
      user: {
        uid: 'r1-test-user',
        email: 'r1@example.com',
        displayName: 'Aditya',
        photoURL: null,
      },
      profile: {
        displayName: 'Aditya',
        email: 'r1@example.com',
        startDate: TODAY,
        dailyTargetHours: 3.5,
        theme: 'light',
        showDailyBriefing: false,
        roadmapVersion: 3,
      },
      loading: false,
      authorized: true,
      authError: null,
      signIn: async () => {},
      signInWithEmail: async () => {},
      signOut: async () => {},
    });
    w.__r1SeedStore = () => {};
  });
}

test.describe('Task R1 — JavaScript Learning Content Removed Verification', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test('desktop 1440x900: Dashboard, Topic Quiz (opens directly to Java), Practice, Resources, Landing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await installR1MockRoutes(page);

    // 1. Dashboard & Topic Quiz opens directly to Java topics (skips language picker!)
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('start-topic-quiz-btn')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('body')).not.toContainText(/JavaScript Added from Week 1/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-dashboard.png') });

    await page.getByTestId('start-topic-quiz-btn').click();
    await expect(page.getByTestId('quiz-step-topic')).toBeVisible({ timeout: 10000 });
    await expect(page.getByTestId('quiz-step-language')).toBeHidden();
    await expect(page.getByTestId('quiz-topic-java-loops')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-quiz-java-topics.png') });
    await page.keyboard.press('Escape');

    // 2. Practice Finder: no JavaScript Practice section
    await page.goto('/practice', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await expect(page.locator('body')).not.toContainText(/JavaScript Practice & Study Plans/i);
    await expect(page.locator('body')).not.toContainText(/30 Days of JS/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-practice.png') });

    // 3. Resources: no JS-only resources
    await page.goto('/resources', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await expect(page.locator('body')).not.toContainText(/javascript\.info/i);
    await expect(page.locator('body')).not.toContainText(/MDN JavaScript Docs/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-resources.png') });

    // 4. Week 1: no JS track filter chip, zero overflow
    await page.goto('/week/1', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await expect(page.getByRole('button', { name: 'JS', exact: true })).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/w1-js-01/i);
    await expect(page.locator('body')).not.toContainText(/Java \+ JS/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-week1.png') });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(2);
  });

  test('mobile 390x844: Week 1, Topic Quiz, and Landing page clean with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await installR1MockRoutes(page);

    await page.goto('/week/1', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await expect(page.getByRole('button', { name: 'JS', exact: true })).toHaveCount(0);
    const weekOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(weekOverflow).toBeLessThanOrEqual(2);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390x844-week1.png') });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('start-topic-quiz-btn')).toBeVisible({ timeout: 20000 });
    await page.getByTestId('start-topic-quiz-btn').click();
    await expect(page.getByTestId('quiz-step-topic')).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-390x844-quiz-java.png') });

    const quizOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(quizOverflow).toBeLessThanOrEqual(2);
  });

  test('public landing page copy has no JavaScript learning mentions', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    await expect(page.locator('body')).not.toContainText(/JavaScript from Week 1/i);
    await expect(page.locator('body')).not.toContainText(/Vanilla JS/i);
    await expect(page.locator('body')).not.toContainText(/Java, JS, DSA/i);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-login.png') });
  });
});
