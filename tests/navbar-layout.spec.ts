// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZAAWQJGKYD
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/a2z-integration/navbar');
const NAVBAR_WIDTHS = [1024, 1280, 1366, 1440, 1536, 1920] as const;

async function installNavMockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__navMockAuth) return window.__navMockAuth();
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
      (m) => `${m}\n  if (typeof window !== 'undefined' && window.__navInitStore) { window.__navInitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__navMockAuth = () => ({
      user: {
        uid: 'nav-test-uid',
        email: 'adityarajguptacahs@gmail.com',
        emailVerified: true,
        displayName: 'Adi',
      },
      profile: {
        displayName: 'Adi',
        email: 'adityarajguptacahs@gmail.com',
        startDate: '2026-12-01',
        dailyTargetHours: 3.5,
        createdAt: '2026-12-01T00:00:00.000Z',
        theme: 'light',
        showDailyBriefing: false,
        roadmapVersion: 2,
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
    w.__navInitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false, focusTimerStartedAt: Date.now() - 45_000 });
      });
    };
  });
}

test.describe('Navbar bounding box & gap audit across desktop widths', () => {
  test('zero nav overlap, >= 8px gaps, and zero bar overflow at 1024..1920px', async ({
    browser,
  }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    for (const width of NAVBAR_WIDTHS) {
      const context = await browser.newContext({ viewport: { width, height: 800 } });
      const page = await context.newPage();
      await installNavMockRoutes(page);
      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      const topbar = page.getByTestId('desktop-topbar');
      await expect(topbar).toBeVisible();

      const audit = await page.evaluate(() => {
        const bar = document.querySelector('[data-testid="desktop-topbar"]')!;
        const barRect = bar.getBoundingClientRect();
        const items = Array.from(
          bar.querySelectorAll<HTMLElement>(
            '[data-testid="topnav-brand"], [data-topnav-item="true"], [data-topnav-util="true"]'
          )
        ).filter((el) => {
          const s = window.getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
        });

        const rects = items.map((el) => ({
          label: el.innerText.replace(/\s+/g, ' ').trim() || el.getAttribute('aria-label') || 'icon',
          rect: el.getBoundingClientRect(),
        }));

        const collisions: string[] = [];
        for (let i = 0; i < rects.length; i += 1) {
          const a = rects[i];
          for (let j = i + 1; j < rects.length; j += 1) {
            const b = rects[j];
            const horizOverlap = Math.min(a.rect.right, b.rect.right) > Math.max(a.rect.left, b.rect.left);
            const vertOverlap = Math.min(a.rect.bottom, b.rect.bottom) > Math.max(a.rect.top, b.rect.top);
            if (horizOverlap && vertOverlap) {
              collisions.push(`Overlap: "${a.label}" & "${b.label}"`);
            } else if (vertOverlap) {
              const gap = Math.min(
                Math.abs(b.rect.left - a.rect.right),
                Math.abs(a.rect.left - b.rect.right)
              );
              if (a.rect.right <= b.rect.left || b.rect.right <= a.rect.left) {
                const signedGap =
                  a.rect.right <= b.rect.left ? b.rect.left - a.rect.right : a.rect.left - b.rect.right;
                if (signedGap < 7.5) {
                  collisions.push(`Tight gap (${signedGap.toFixed(1)}px): "${a.label}" -> "${b.label}"`);
                }
                void gap;
              }
            }
          }
        }

        const overflowsBar = bar.scrollWidth > barRect.width + 1 || rects.some((r) => r.rect.right > barRect.right + 1);
        return {
          barWidth: barRect.width,
          barScrollWidth: bar.scrollWidth,
          overflowsBar,
          visibleCount: rects.length,
          collisions,
        };
      });

      expect(audit.overflowsBar, `Navbar overflows at ${width}px (scrollWidth=${audit.barScrollWidth} > ${audit.barWidth})`).toBe(false);
      expect(audit.collisions, `Navbar spacing issues at ${width}px: ${audit.collisions.join('; ')}`).toEqual([]);

      if (width === 1024) {
        await expect(page.getByTestId('topnav-more-btn')).toBeVisible();
      } else {
        await expect(page.getByTestId('topnav-more-btn')).toBeHidden();
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `navbar-${width}.png`),
        clip: { x: 0, y: 0, width, height: 84 },
      });

      await context.close();
    }
  });
});
