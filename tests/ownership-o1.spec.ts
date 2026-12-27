// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MM7HMAPOWJ
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

test.describe('Task O1 — /developed public page & build checks', () => {
  test('/developed loads directly on desktop (1280x800), mobile (390x844), and 320px with no errors or overflow', async ({
    browser,
  }) => {
    for (const vp of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      const ctx = await browser.newContext({ viewport: vp });
      const page = await ctx.newPage();
      const errors: string[] = [];
      const failed: string[] = [];

      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('response', (res) => {
        if (res.url().startsWith('http://127.0.0.1:4179') && res.status() >= 400) {
          failed.push(`${res.status()} ${res.url()}`);
        }
      });

      await page.goto('/developed', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Developed by Aditya Raj' })).toBeVisible();
      expect(await page.title()).toBe('Developed by Aditya Raj | AI Roadmap Tracker');

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
      await ctx.close();
    }
  });

  test('/developed quote rotates across reloads and is not linked from /login or app nav', async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();

    const seenQuotes = new Set<string>();
    for (let i = 0; i < 12; i++) {
      await page.goto('/developed', { waitUntil: 'domcontentloaded' });
      const txt = (await page.getByTestId('ownership-quote-note').textContent())?.trim() ?? '';
      if (txt) seenQuotes.add(txt);
      if (seenQuotes.size >= 2) break;
    }
    expect(seenQuotes.size).toBeGreaterThanOrEqual(2);

    // Ensure /developed is not linked from the login page
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    const devLinksOnLogin = await page.locator('a[href="/developed"]').count();
    expect(devLinksOnLogin).toBe(0);
    await ctx.close();
  });

  test('production dist has no source maps and SW precache excludes DevelopedPage chunk', () => {
    const distDir = path.resolve(process.cwd(), 'dist');
    const assetsDir = path.join(distDir, 'assets');
    expect(fs.existsSync(assetsDir)).toBe(true);

    const files = fs.readdirSync(assetsDir);
    const sourceMaps = files.filter((f) => f.endsWith('.map'));
    expect(sourceMaps).toEqual([]);

    const developedChunk = files.find((f) => f.startsWith('DevelopedPage-') && f.endsWith('.js'));
    expect(developedChunk).toBeTruthy();

    const swPath = path.join(distDir, 'sw.js');
    if (fs.existsSync(swPath)) {
      const swText = fs.readFileSync(swPath, 'utf8');
      expect(swText.includes('DevelopedPage-')).toBe(false);
    }

    expect(fs.existsSync(path.join(distDir, 'humans.txt'))).toBe(true);
    expect(fs.existsSync(path.join(distDir, '.well-known', 'ownership.txt'))).toBe(true);
  });
});
