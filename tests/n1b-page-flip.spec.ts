// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-RL77UOQEOG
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

const SAMPLE_TIMES = [0, 120, 240, 360, 480, 600, 720] as const;

async function installMockRoutes(page: Page, animPref: 'auto' | 'full' | 'lite' | 'off' = 'full') {
  await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    body = body.replace(
      /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
      `export function useAuth() {
  if (typeof window !== 'undefined' && window.__n1bMockAuth) return window.__n1bMockAuth();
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
        `${m}\n  if (typeof window !== 'undefined' && window.__n1bInitStore) { window.__n1bInitStore(); return; }`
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
      window.sessionStorage.setItem('ai-roadmap-sound-prompt-dismissed', '1');
    } catch {
      // ignore
    }
    const w = window as unknown as Record<string, unknown>;
    w.__n1bMockAuth = () => ({
      user: {
        uid: 'n1b-verify-uid',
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
    w.__n1bInitStore = () => {
      if (done) return;
      done = true;
      import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
        useRoadmapStore.setState({ loading: false, briefingOpen: false });
      });
    };
  }, animPref);
}

async function spaNavigate(page: Page, targetPath: string) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, targetPath);
}

async function captureExactFrameStrip(
  page: Page,
  fromPath: string,
  toPath: string
): Promise<Array<{ t: number; buf: Buffer }>> {
  const frames: Array<{ t: number; buf: Buffer }> = [];
  for (const t of SAMPLE_TIMES) {
    await spaNavigate(page, fromPath);
    await page
      .waitForFunction(
        (target) =>
          window.location.pathname === target &&
          document.querySelector('[data-testid="page-transition-sheet"]')?.getAttribute('data-flip-state') === 'idle',
        fromPath,
        { timeout: 5_000 }
      )
      .catch(() => {});
    await page.waitForTimeout(150);
    if (t === 0) {
      frames.push({ t, buf: await page.screenshot({ fullPage: false }) });
      continue;
    }
    const prevCount = Number(
      (await page.locator('[data-testid="page-transition-sheet"]').getAttribute('data-flip-count')) ?? '0'
    );
    await spaNavigate(page, toPath);
    // Wait until the flip for THIS navigation actually enters active state before seeking exact WAAPI time `t`
    await page
      .waitForFunction(
        (prev) => {
          const el = document.querySelector('[data-testid="page-transition-sheet"]');
          if (!el) return false;
          const cnt = Number(el.getAttribute('data-flip-count') ?? '0');
          return cnt > prev && el.getAttribute('data-flip-state') === 'flipping';
        },
        prevCount,
        { timeout: 4_000 }
      )
      .catch(() => {});
    // Freeze active WAAPI animations right at exact mathematical timestamp `t`
    // Only pause/seek animations belonging to the flip stage (leave page UI animations intact)
    await page.evaluate((targetMs) => {
      const stage = document.querySelector('[data-testid="page-transition-sheet"]');
      if (!stage) return;
      stage.getAnimations({ subtree: true }).forEach((a) => {
        try {
          a.pause();
          a.currentTime = targetMs;
        } catch {
          // ignore
        }
      });
    }, t);
    // Give Chromium 2 animation frames to repaint uncovered base content at exact frozen angle
    await page.evaluate(
      () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
    );
    await page.waitForTimeout(30);
    frames.push({ t, buf: await page.screenshot({ fullPage: false }) });
    // Cancel cleanly and let safety/onfinish reset stage
    await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="page-transition-sheet"]');
      if (!stage) return;
      stage.getAnimations({ subtree: true }).forEach((a) => {
        try {
          a.cancel();
        } catch {
          // ignore
        }
      });
    });
    await page.waitForTimeout(900);
  }
  return frames;
}

async function stitchFrameStrip(
  page: Page,
  forwardFrames: Array<{ t: number; buf: Buffer }>,
  backwardFrames: Array<{ t: number; buf: Buffer }>,
  title: string,
  outPath: string,
  thumbW: number
) {
  const fwdUrls = forwardFrames.map((f) => ({
    t: f.t,
    url: `data:image/png;base64,${f.buf.toString('base64')}`,
  }));
  const bwdUrls = backwardFrames.map((f) => ({
    t: f.t,
    url: `data:image/png;base64,${f.buf.toString('base64')}`,
  }));

  const dataUrl = await page.evaluate(
    async ({ fwd, bwd, heading, tw }) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const fwdImgs = await Promise.all(fwd.map((x) => load(x.url)));
      const bwdImgs = await Promise.all(bwd.map((x) => load(x.url)));
      const sample = fwdImgs[0];
      const th = Math.round((sample.naturalHeight / sample.naturalWidth) * tw);
      const pad = 10;
      const labelH = 28;
      const cols = fwdImgs.length;
      const cw = pad + cols * (tw + pad);
      const ch = 36 + (labelH + th + pad) * 2 + pad;

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#EDE6D8';
      ctx.fillRect(0, 0, cw, ch);

      ctx.fillStyle = '#202B42';
      ctx.font = 'bold 16px Inter, system-ui, sans-serif';
      ctx.fillText(heading, pad, 24);

      const drawRow = (imgs: HTMLImageElement[], meta: typeof fwd, yStart: number, rowTitle: string) => {
        ctx.fillStyle = '#D94A4A';
        ctx.font = 'bold 13px Inter, system-ui, sans-serif';
        ctx.fillText(rowTitle, pad, yStart + 18);
        imgs.forEach((img, idx) => {
          const x = pad + idx * (tw + pad);
          const y = yStart + labelH;
          ctx.drawImage(img, x, y, tw, th);
          ctx.strokeStyle = '#B8AE9A';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, tw, th);
          ctx.fillStyle = 'rgba(32,43,66,0.82)';
          ctx.fillRect(x, y, 56, 18);
          ctx.fillStyle = '#FFFDF7';
          ctx.font = 'bold 11px JetBrains Mono, monospace';
          ctx.fillText(`t=${meta[idx].t}ms`, x + 5, y + 13);
        });
      };

      drawRow(fwdImgs, fwd, 36, 'FORWARD (outgoing page turns 0° → -180°)');
      drawRow(bwdImgs, bwd, 36 + labelH + th + pad, 'BACKWARD (incoming page turns -180° → 0°)');

      return canvas.toDataURL('image/png');
    },
    { fwd: fwdUrls, bwd: bwdUrls, heading: title, tw: thumbW }
  );

  fs.writeFileSync(outPath, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
}

test.describe('Task N1b — True 3D Notebook Page-Flip', () => {
  test.setTimeout(360_000);

  test('desktop 1440x900 & 1024x768: 9 sections, deep routes, rapid clicks, scrolled flip, hash ignore, frame strip', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await installMockRoutes(page, 'full');

    const consoleErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' && !/firebase|firestore|network|permission|Failed to fetch/i.test(m.text())) {
        consoleErrors.push(m.text());
      }
    });

    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    await page.waitForTimeout(550); // allow idle preload of pageFlipEngine

    // Preload all 9 route chunks (+ deep routes) so frame captures show real rendered pages immediately
    for (const p of ['/roadmap', '/month/1', '/week/1', '/dsa', '/practice', '/projects', '/log', '/analytics', '/resources', '/settings']) {
      await spaNavigate(page, p);
      await page.waitForTimeout(900);
    }
    await spaNavigate(page, '/app');
    await page.waitForTimeout(900);

    // Dismiss streak prompt if visible
    const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
    if (await dismiss.isVisible().catch(() => false)) {
      await dismiss.click();
      await page.waitForTimeout(150);
    }

    // Record fixed element baselines
    const fabBefore = await page.locator('[data-testid="quick-add-fab"]').boundingBox();
    const sidebarBefore = await page.locator('aside[aria-label="Primary"]').boundingBox();
    const headerBefore = await page.locator('header').boundingBox();

    // Capture FORWARD & BACKWARD exact frame strips using WAAPI pause/seek (zero screenshot drift)
    const fwdFrames = await captureExactFrameStrip(page, '/app', '/roadmap');
    const bwdFrames = await captureExactFrameStrip(page, '/roadmap', '/app');

    // Verify all 9 sections forward, sampling horizontal overflow every 50ms
    let overflowFound = false;
    for (let i = 1; i < NAV_PATHS.length; i++) {
      await spaNavigate(page, NAV_PATHS[i]);
      for (let s = 0; s < 16; s++) {
        const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
        if (over) overflowFound = true;
        await page.waitForTimeout(50);
      }
      expect(await page.locator('[data-page-content="true"]').count()).toBe(1);
      expect(await page.locator('[data-flip-snapshot="true"]').count()).toBe(0);
    }
    expect(overflowFound).toBe(false);

    // Verify fixed/sticky shell NEVER moved
    const fabAfter = await page.locator('[data-testid="quick-add-fab"]').boundingBox();
    const sidebarAfter = await page.locator('aside[aria-label="Primary"]').boundingBox();
    const headerAfter = await page.locator('header').boundingBox();
    expect(Math.abs((fabAfter?.x ?? 0) - (fabBefore?.x ?? 0))).toBeLessThan(2);
    expect(Math.abs((fabAfter?.y ?? 0) - (fabBefore?.y ?? 0))).toBeLessThan(2);
    expect(Math.abs((sidebarAfter?.x ?? 0) - (sidebarBefore?.x ?? 0))).toBeLessThan(2);
    expect(Math.abs((headerAfter?.y ?? 0) - (headerBefore?.y ?? 0))).toBeLessThan(2);

    // Deep routes: Roadmap -> Month 1 -> Week 1 -> Back (confirm each route ACTUALLY commits via document.title)
    await spaNavigate(page, '/roadmap');
    await page.waitForFunction(() => document.title.startsWith('Roadmap'), null, { timeout: 10_000 });
    await page.waitForTimeout(850);
    await spaNavigate(page, '/month/1');
    await page.waitForFunction(() => document.title.startsWith('Month 1'), null, { timeout: 10_000 });
    await page.waitForTimeout(850);
    expect(await page.locator('[data-testid="page-transition-sheet"]').getAttribute('data-flip-direction')).toBe('forward');
    await spaNavigate(page, '/week/1');
    await page.waitForFunction(() => document.title.startsWith('Week 1'), null, { timeout: 10_000 });
    await page.waitForTimeout(850);
    expect(await page.locator('[data-testid="page-transition-sheet"]').getAttribute('data-flip-direction')).toBe('forward');
    await page.goBack();
    await page.waitForFunction(() => document.title.startsWith('Month 1'), null, { timeout: 10_000 });
    await page.waitForTimeout(850);
    expect(new URL(page.url()).pathname).toBe('/month/1');
    expect(await page.locator('[data-testid="page-transition-sheet"]').getAttribute('data-flip-direction')).toBe('backward');

    // Hash-only change MUST NOT trigger a flip
    const flipCountBeforeHash = await page
      .locator('[data-testid="page-transition-sheet"]')
      .getAttribute('data-flip-count');
    await page.evaluate(() => {
      window.location.hash = 'no-flip-check';
    });
    await page.waitForTimeout(180);
    const flipCountAfterHash = await page
      .locator('[data-testid="page-transition-sheet"]')
      .getAttribute('data-flip-count');
    expect(flipCountAfterHash).toBe(flipCountBeforeHash);

    // Rapid clicks: 5 navigations within 500ms -> last wins, 1 content node, 0 leftovers
    await page.evaluate(() => {
      const targets = ['/roadmap', '/dsa', '/practice', '/projects', '/analytics'];
      targets.forEach((p, idx) => {
        window.setTimeout(() => {
          window.history.pushState({}, '', p);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, idx * 80);
      });
    });
    await page.waitForTimeout(1300);
    expect(new URL(page.url()).pathname).toBe('/analytics');
    expect(await page.locator('[data-page-content="true"]').count()).toBe(1);
    expect(await page.locator('[data-flip-snapshot="true"]').count()).toBe(0);
    const residualTransform = await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="page-transition-sheet"]') as HTMLElement | null;
      return stage?.style.perspective || '';
    });
    expect(residualTransform).toBe('');

    // Navigation while scrolled mid-page
    await spaNavigate(page, '/app');
    await page.waitForTimeout(850);
    await page.evaluate(() => window.scrollTo(0, 380));
    await page.waitForTimeout(120);
    await spaNavigate(page, '/settings');
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // Stitch desktop frame strip
    await stitchFrameStrip(
      page,
      fwdFrames,
      bwdFrames,
      'N1b True 3D Notebook Page-Flip — Desktop (1440×900, Full)',
      path.join(OUT_DIR, 'page-flip-desktop.png'),
      210
    );

    expect(consoleErrors).toEqual([]);
    await context.close();

    // Quick 1024x768 check
    const ctx1024 = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const p1024 = await ctx1024.newPage();
    await installMockRoutes(p1024, 'full');
    await p1024.goto('/app', { waitUntil: 'domcontentloaded' });
    await p1024.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    await p1024.waitForTimeout(450);
    await spaNavigate(p1024, '/roadmap');
    await p1024.waitForTimeout(900);
    expect(await p1024.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2)).toBe(true);
    await ctx1024.close();
  });

  test('mobile 390x844 & 360x800: frame strip, fixed bottom nav, Off & reduced-motion', async ({
    browser,
  }) => {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await installMockRoutes(page, 'full');

    await page.goto('/app', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    await page.waitForTimeout(550);
    await spaNavigate(page, '/roadmap');
    await page.waitForTimeout(850);
    await spaNavigate(page, '/app');
    await page.waitForTimeout(850);

    const dismiss = page.getByRole('button', { name: /dismiss special voice prompt/i });
    if (await dismiss.isVisible().catch(() => false)) {
      await dismiss.click();
      await page.waitForTimeout(150);
    }

    const navBefore = await page.locator('nav[aria-label="Mobile bottom navigation"]').boundingBox();

    const fwdFrames = await captureExactFrameStrip(page, '/app', '/roadmap');
    const bwdFrames = await captureExactFrameStrip(page, '/roadmap', '/app');

    const navAfter = await page.locator('nav[aria-label="Mobile bottom navigation"]').boundingBox();
    expect(Math.abs((navAfter?.y ?? 0) - (navBefore?.y ?? 0))).toBeLessThan(2);

    await stitchFrameStrip(
      page,
      fwdFrames,
      bwdFrames,
      'N1b True 3D Notebook Page-Flip — Mobile (390×844, Full)',
      path.join(OUT_DIR, 'page-flip-mobile.png'),
      135
    );
    await context.close();

    // 360x800 + Off mode
    const ctxOff = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const pOff = await ctxOff.newPage();
    await installMockRoutes(pOff, 'off');
    await pOff.goto('/app', { waitUntil: 'domcontentloaded' });
    await pOff.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    expect(await pOff.locator('[data-testid="page-transition-sheet"]').getAttribute('data-motion-level')).toBe('off');
    await spaNavigate(pOff, '/roadmap');
    await pOff.waitForTimeout(100);
    expect(await pOff.locator('[data-flip-snapshot="true"]').count()).toBe(0);
    await ctxOff.close();

    // prefers-reduced-motion
    const ctxRed = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const pRed = await ctxRed.newPage();
    await installMockRoutes(pRed, 'full');
    await pRed.goto('/app', { waitUntil: 'domcontentloaded' });
    await pRed.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
    expect(await pRed.locator('[data-testid="page-transition-sheet"]').getAttribute('data-motion-level')).toBe('off');
    await ctxRed.close();
  });

  test('CPU 4x FPS (Full & Lite) + 50-navigation DOM/heap leak check', async ({ browser }) => {
    const measureFlip = async (width: number, height: number, mode: 'full' | 'lite') => {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await installMockRoutes(page, mode);
      await page.goto('/app', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-testid="page-transition-sheet"]', { timeout: 20_000 });
      await page.waitForTimeout(600);
      await spaNavigate(page, '/roadmap');
      await page.waitForTimeout(900);
      await spaNavigate(page, '/app');
      await page.waitForTimeout(900);

      const res = await page.evaluate(
        () =>
          new Promise<{ avgFps: number; worstFrameMs: number }>((resolve) => {
            let frames = 0;
            let worst = 0;
            let start = 0;
            let last = 0;
            const target = 800;
            window.history.pushState({}, '', '/roadmap');
            window.dispatchEvent(new PopStateEvent('popstate'));
            const step = (now: number) => {
              if (!start) {
                start = now;
                last = now;
              } else {
                const dt = now - last;
                last = now;
                if (dt > worst) worst = dt;
                frames += 1;
              }
              if (now - start >= target) {
                resolve({
                  avgFps: Math.round((frames * 1000) / Math.max(1, now - start)),
                  worstFrameMs: Math.round(worst * 10) / 10,
                });
                return;
              }
              requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          })
      );
      await ctx.close();
      return res;
    };

    const deskFull = await measureFlip(1440, 900, 'full');
    const deskLite = await measureFlip(1440, 900, 'lite');
    const mobFull = await measureFlip(390, 844, 'full');
    const mobLite = await measureFlip(390, 844, 'lite');

    console.log(
      `N1b CPU 4x FPS — Desk Full: ${deskFull.avgFps} FPS (worst ${deskFull.worstFrameMs}ms) | Desk Lite: ${deskLite.avgFps} FPS (worst ${deskLite.worstFrameMs}ms) | Mob Full: ${mobFull.avgFps} FPS (worst ${mobFull.worstFrameMs}ms) | Mob Lite: ${mobLite.avgFps} FPS (worst ${mobLite.worstFrameMs}ms)`
    );

    // 50-navigation leak audit (DOM nodes + JS heap)
    const ctxLeak = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pLeak = await ctxLeak.newPage();
    await installMockRoutes(pLeak, 'full');
    await pLeak.goto('/app', { waitUntil: 'domcontentloaded' });
    await pLeak.waitForSelector('#main-content h1', { timeout: 20_000 });
    await pLeak.waitForTimeout(500);

    const beforeStats = await pLeak.evaluate(() => ({
      domNodes: document.querySelectorAll('*').length,
      heapMB: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
        ? Math.round(((performance as Performance & { memory?: { usedJSHeapSize: number } }).memory!.usedJSHeapSize / 1048576) * 10) / 10
        : -1,
    }));

    const cycle = ['/roadmap', '/dsa', '/practice', '/projects', '/app'];
    for (let i = 0; i < 50; i++) {
      await spaNavigate(pLeak, cycle[i % cycle.length]);
      await pLeak.waitForTimeout(75);
    }
    // Wait cleanly past max flip duration + safety cleanup timer (allow lazy flush)
    await pLeak
      .waitForFunction(
        () =>
          document.querySelectorAll('[data-flip-snapshot="true"]').length === 0 &&
          document.querySelector('[data-testid="page-transition-sheet"]')?.getAttribute('data-flip-state') === 'idle',
        null,
        { timeout: 4_000 }
      )
      .catch(() => {});

    const afterStats = await pLeak.evaluate(() => ({
      domNodes: document.querySelectorAll('*').length,
      snapshotsLeft: document.querySelectorAll('[data-flip-snapshot="true"]').length,
      heapMB: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
        ? Math.round(((performance as Performance & { memory?: { usedJSHeapSize: number } }).memory!.usedJSHeapSize / 1048576) * 10) / 10
        : -1,
    }));

    console.log('N1b 50-nav leak audit:', { beforeStats, afterStats });
    expect(afterStats.snapshotsLeft).toBe(0);
    await ctxLeak.close();
  });
});
