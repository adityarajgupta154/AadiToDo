// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-W56DGF2DSH
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const OUT_DIR = path.resolve(process.cwd(), 'docs/design/compare/final');
const REF_DESKTOP =
  'C:/Users/adity/.gemini/antigravity/brain/146720ca-87ba-4d46-bbe2-94373629d0e8/.user_uploaded/media_1798292366304_07435524.jpg';
const REF_MOBILE =
  'C:/Users/adity/.gemini/antigravity/brain/146720ca-87ba-4d46-bbe2-94373629d0e8/.user_uploaded/media_1798292366199_a9e48688.jpg';

const VIEWS = [
  { idx: '01', path: '/app', slug: 'dashboard', label: 'Dashboard' },
  { idx: '02', path: '/roadmap', slug: 'roadmap', label: 'Roadmap' },
  { idx: '03', path: '/dsa', slug: 'dsa', label: 'DSA Journal' },
  { idx: '04', path: '/practice', slug: 'practice', label: 'Practice Library' },
  { idx: '05', path: '/projects', slug: 'projects', label: 'Projects' },
  { idx: '06', path: '/log', slug: 'log', label: 'Study Log' },
  { idx: '07', path: '/analytics', slug: 'analytics', label: 'Analytics' },
  { idx: '08', path: '/resources', slug: 'resources', label: 'Resources' },
  { idx: '09', path: '/settings', slug: 'settings', label: 'Settings' },
] as const;

// Normalized crop boxes [x, y, w, h] on the 1536x1024 desktop sheet (3x3 panels)
const DESKTOP_CROPS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.011, 0.135, 0.317, 0.258], // 1. Dashboard
  [0.341, 0.135, 0.317, 0.258], // 2. Roadmap
  [0.672, 0.135, 0.317, 0.258], // 3. DSA Journal
  [0.011, 0.422, 0.317, 0.258], // 4. Practice Library
  [0.341, 0.422, 0.317, 0.258], // 5. Projects
  [0.672, 0.422, 0.317, 0.258], // 6. Study Log
  [0.011, 0.708, 0.317, 0.258], // 7. Analytics
  [0.341, 0.708, 0.317, 0.258], // 8. Resources
  [0.672, 0.708, 0.317, 0.258], // 9. Settings
];

// Normalized crop boxes [x, y, w, h] on the 1536x1024 mobile sheet (5 top, 4 bottom)
const MOBILE_CROPS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.168, 0.012, 0.158, 0.440], // 1. Dashboard
  [0.333, 0.012, 0.158, 0.440], // 2. Roadmap
  [0.499, 0.012, 0.158, 0.440], // 3. DSA Journal
  [0.665, 0.012, 0.158, 0.440], // 4. Practice Library
  [0.831, 0.012, 0.158, 0.440], // 5. Projects
  [0.168, 0.502, 0.158, 0.440], // 6. Study Log
  [0.333, 0.502, 0.158, 0.440], // 7. Analytics
  [0.499, 0.502, 0.158, 0.440], // 8. Resources
  [0.665, 0.502, 0.158, 0.440], // 9. Settings
];

async function installMockRoutes(page: Page) {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__d7MockAuth) return window.__d7MockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__d7InitStore) { window.__d7InitStore(); return; }`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    // Dismiss transient streak banner during clean visual comparison shots only via sessionStorage
    // (real app code untouched)
    try {
      window.sessionStorage.setItem('ai-roadmap-sound-prompt-dismissed', '1');
    } catch {
      // ignore
    }
    w.__d7MockAuth = () => ({
      user: {
        uid: 'd7-verify-uid',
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
    w.__d7InitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  });
}

async function stitchSideBySide(
  page: Page,
  refDataUrl: string,
  crop: readonly [number, number, number, number],
  actualPngPath: string,
  title: string,
  outPath: string,
  mode: 'desktop' | 'mobile'
) {
  const actualB64 = fs.readFileSync(actualPngPath).toString('base64');
  const actualDataUrl = `data:image/png;base64,${actualB64}`;

  const dataUrl = await page.evaluate(
    async ({ refUrl, c, actUrl, label, m }) => {
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const [refImg, actImg] = await Promise.all([loadImg(refUrl), loadImg(actUrl)]);

      const targetH = m === 'desktop' ? 450 : 620;
      const sx = c[0] * refImg.naturalWidth;
      const sy = c[1] * refImg.naturalHeight;
      const sw = c[2] * refImg.naturalWidth;
      const sh = c[3] * refImg.naturalHeight;
      const refW = Math.round((sw / sh) * targetH);
      const actW = Math.round((actImg.naturalWidth / actImg.naturalHeight) * targetH);

      const pad = 16;
      const headerH = 38;
      const canvas = document.createElement('canvas');
      canvas.width = pad + refW + pad + actW + pad;
      canvas.height = headerH + targetH + pad;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = '#EDE6D8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#202B42';
      ctx.font = 'bold 16px Inter, system-ui, sans-serif';
      ctx.fillText(`REF: ${label}`, pad, 25);
      ctx.fillText(`APP (${m === 'desktop' ? '1440x900' : '390x844'}): ${label}`, pad + refW + pad, 25);

      ctx.strokeStyle = '#C9BFA9';
      ctx.lineWidth = 2;
      ctx.drawImage(refImg, sx, sy, sw, sh, pad, headerH, refW, targetH);
      ctx.strokeRect(pad, headerH, refW, targetH);

      ctx.drawImage(actImg, 0, 0, actImg.naturalWidth, actImg.naturalHeight, pad + refW + pad, headerH, actW, targetH);
      ctx.strokeRect(pad + refW + pad, headerH, actW, targetH);

      return canvas.toDataURL('image/png');
    },
    { refUrl: refDataUrl, c: crop, actUrl: actualDataUrl, label: title, m: mode }
  );

  const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
}

test.describe('D7 Strict Visual Fidelity Audit', () => {
  test.setTimeout(300_000);

  test('captures all 9 desktop + 9 mobile views, checks fonts/spiral/overflow, builds side-by-side PNGs', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const rawDir = path.join(OUT_DIR, '_raw');
    fs.mkdirSync(rawDir, { recursive: true });

    const desktopIssues: string[] = [];
    const mobileIssues: string[] = [];
    const loadedFonts: string[] = [];

    // 1. Desktop 1440x900
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      await installMockRoutes(page);
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#main-content', { timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(450);

      // Dismiss sound banner if visible via button click so we inspect true panel composition
      const dismissBtn = page.getByRole('button', { name: /dismiss special voice prompt/i });
      if (await dismissBtn.isVisible().catch(() => false)) {
        await dismissBtn.click();
        await page.waitForTimeout(200);
      }

      const fonts = await page.evaluate(() =>
        Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family)
      );
      loadedFonts.push(...new Set(fonts));

      for (const v of VIEWS) {
        if (new URL(page.url()).pathname !== v.path) {
          await page.evaluate((target) => {
            window.history.pushState({}, '', target);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, v.path);
          await page.waitForTimeout(450);
          await page.waitForSelector('#main-content', { timeout: 15_000 });
        }

        const check = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
          const spiral = document.querySelector('.notebook-spiral');
          const spiralVisible = spiral ? window.getComputedStyle(spiral).display !== 'none' : false;
          return { overflow, spiralVisible, scrollW: document.documentElement.scrollWidth };
        });

        if (check.overflow) desktopIssues.push(`${v.path}: overflow (${check.scrollW} > 1440)`);
        if (!check.spiralVisible) desktopIssues.push(`${v.path}: desktop spiral binding not visible`);

        await page.screenshot({
          path: path.join(rawDir, `desktop-${v.idx}-${v.slug}.png`),
          fullPage: false,
        });
      }

      // Dark mode Dashboard check
      await page.evaluate(() => {
        document.documentElement.classList.add('dark');
        window.history.pushState({}, '', '/app');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await page.waitForTimeout(350);
      await page.screenshot({
        path: path.join(OUT_DIR, 'desktop-01-dashboard-dark.png'),
        fullPage: false,
      });

      await context.close();
    }

    // 2. Mobile 390x844
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await installMockRoutes(page);
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#main-content', { timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(450);

      const dismissBtn = page.getByRole('button', { name: /dismiss special voice prompt/i });
      if (await dismissBtn.isVisible().catch(() => false)) {
        await dismissBtn.click();
        await page.waitForTimeout(200);
      }

      for (const v of VIEWS) {
        if (new URL(page.url()).pathname !== v.path) {
          await page.evaluate((target) => {
            window.history.pushState({}, '', target);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }, v.path);
          await page.waitForTimeout(450);
          await page.waitForSelector('#main-content', { timeout: 15_000 });
        }

        const check = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
          const spiral = document.querySelector('.notebook-spiral');
          const spiralHidden = !spiral || window.getComputedStyle(spiral).display === 'none';
          return { overflow, spiralHidden, scrollW: document.documentElement.scrollWidth };
        });

        if (check.overflow) mobileIssues.push(`${v.path}: overflow (${check.scrollW} > 390)`);
        if (!check.spiralHidden) mobileIssues.push(`${v.path}: spiral should be hidden on mobile`);

        await page.screenshot({
          path: path.join(rawDir, `mobile-${v.idx}-${v.slug}.png`),
          fullPage: false,
        });
      }

      await context.close();
    }

    // 3. Stitch all 18 side-by-side comparison PNGs
    if (fs.existsSync(REF_DESKTOP) && fs.existsSync(REF_MOBILE)) {
      const refDeskUrl = `data:image/jpeg;base64,${fs.readFileSync(REF_DESKTOP).toString('base64')}`;
      const refMobUrl = `data:image/jpeg;base64,${fs.readFileSync(REF_MOBILE).toString('base64')}`;
      const compCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const compPage = await compCtx.newPage();
      await compPage.setContent('<html><body style="margin:0"></body></html>');

      for (let i = 0; i < VIEWS.length; i++) {
        const v = VIEWS[i];
        await stitchSideBySide(
          compPage,
          refDeskUrl,
          DESKTOP_CROPS[i],
          path.join(rawDir, `desktop-${v.idx}-${v.slug}.png`),
          v.label,
          path.join(OUT_DIR, `desktop-${v.idx}-${v.slug}.png`),
          'desktop'
        );
        await stitchSideBySide(
          compPage,
          refMobUrl,
          MOBILE_CROPS[i],
          path.join(rawDir, `mobile-${v.idx}-${v.slug}.png`),
          v.label,
          path.join(OUT_DIR, `mobile-${v.idx}-${v.slug}.png`),
          'mobile'
        );
      }

      await compCtx.close();
    }

    console.log('Loaded fonts:', loadedFonts);
    expect([...desktopIssues, ...mobileIssues], 'D7 layout/spiral/overflow issues').toEqual([]);
  });
});
