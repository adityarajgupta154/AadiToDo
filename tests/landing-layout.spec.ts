// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VW6GAFE5BC
import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LANDING_SCREENSHOT_ROOT = path.resolve(process.cwd(), 'docs/screenshots/landing');

interface ViewportSpec {
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
  hasTouch: boolean;
}

const VIEWPORTS: ViewportSpec[] = [
  { name: '1440x900', width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: '1024x768', width: 1024, height: 768, isMobile: false, hasTouch: false },
  { name: '768x1024', width: 768, height: 1024, isMobile: false, hasTouch: true },
  { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '360x800', width: 360, height: 800, isMobile: true, hasTouch: true },
];

const FUN_LEVELS = ['full', 'lite', 'off'] as const;

interface OverlapReport {
  aText: string;
  aSection: string;
  aRect: { left: number; top: number; right: number; bottom: number };
  bText: string;
  bSection: string;
  bRect: { left: number; top: number; right: number; bottom: number };
  area: number;
}

interface ScrollAuditResult {
  scrollY: number;
  maxScroll: number;
  scrollWidth: number;
  innerWidth: number;
  overlaps: OverlapReport[];
  stuckOverlays: string[];
  inactiveVisiblePinned: string[];
}

async function setFunLevel(page: Page, level: (typeof FUN_LEVELS)[number]): Promise<void> {
  await page.evaluate((nextLevel) => {
    window.localStorage.setItem('ai-roadmap-animation-pref', nextLevel);
    window.localStorage.setItem(
      'ai-roadmap-reduce-animations',
      nextLevel === 'off' ? 'true' : 'false'
    );
    window.dispatchEvent(new CustomEvent('ai-roadmap-motion-change'));
  }, level);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.getAttribute('data-fun-level')))
    .toBe(level);
}

async function auditCurrentScrollFrame(page: Page): Promise<ScrollAuditResult> {
  return page.evaluate(async () => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);

    const header = document.querySelector('header');
    const headerRect = header ? header.getBoundingClientRect() : null;
    const headerHeight = headerRect ? Math.max(0, headerRect.bottom) : 0;

    function isHiddenOrClippedSrOnly(el: Element): boolean {
      const style = window.getComputedStyle(el);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        parseFloat(style.opacity || '1') <= 0.05
      ) {
        return true;
      }
      if (style.position === 'absolute' && style.clip === 'rect(0px, 0px, 0px, 0px)') {
        return true;
      }
      if (style.clipPath === 'inset(50%)') return true;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) return true;
      return false;
    }

    function isNodeVisible(el: Element): boolean {
      let cur: Element | null = el;
      while (cur && cur !== document.documentElement) {
        if (cur.getAttribute('aria-hidden') === 'true') return false;
        if (isHiddenOrClippedSrOnly(cur)) return false;
        cur = cur.parentElement;
      }
      return true;
    }

    function getClippedRect(
      raw: DOMRect,
      el: Element
    ): { left: number; top: number; right: number; bottom: number } | null {
      let left = Math.max(0, raw.left);
      let top = Math.max(0, raw.top);
      let right = Math.min(vw, raw.right);
      let bottom = Math.min(vh, raw.bottom);

      let parent = el.parentElement;
      while (parent && parent !== document.body) {
        const ps = window.getComputedStyle(parent);
        const ovX = ps.overflowX;
        const ovY = ps.overflowY;
        const clipsX = ovX === 'hidden' || ovX === 'clip' || ovX === 'auto' || ovX === 'scroll';
        const clipsY = ovY === 'hidden' || ovY === 'clip' || ovY === 'auto' || ovY === 'scroll';
        if (clipsX || clipsY) {
          const pr = parent.getBoundingClientRect();
          if (clipsX) {
            left = Math.max(left, pr.left);
            right = Math.min(right, pr.right);
          }
          if (clipsY) {
            top = Math.max(top, pr.top);
            bottom = Math.min(bottom, pr.bottom);
          }
        }
        parent = parent.parentElement;
      }

      // Sticky navbar covers content behind it only once user scrolls past top of flow.
      const insideHeader = header ? header.contains(el) : false;
      if (!insideHeader && scrollY > 8 && headerRect && headerRect.height > 0) {
        top = Math.max(top, headerHeight);
      }

      if (right - left <= 1 || bottom - top <= 1) return null;
      return { left, top, right, bottom };
    }

    function getOwnerContext(el: Element): {
      sectionId: string;
      blockEl: Element;
      isFixedOverlay: boolean;
    } {
      const section = el.closest('section, header, footer');
      const sectionId =
        section?.id ||
        section?.getAttribute('data-landing-section') ||
        section?.tagName.toLowerCase() ||
        'body';
      const blockEl = el.closest('h1, h2, h3, h4, p, li, a, button') || el;
      let cur: Element | null = el;
      let isFixedOverlay = false;
      while (cur && cur !== document.body) {
        const st = window.getComputedStyle(cur);
        if (st.position === 'fixed') {
          isFixedOverlay = true;
          break;
        }
        cur = cur.parentElement;
      }
      return { sectionId, blockEl, isFixedOverlay };
    }

    interface TextBoxItem {
      el: Element;
      text: string;
      sectionId: string;
      blockEl: Element;
      isFixedOverlay: boolean;
      rect: { left: number; top: number; right: number; bottom: number };
    }

    const items: TextBoxItem[] = [];
    const candidates = document.querySelectorAll('h1, h2, h3, h4, p, span, a, button, li');
    const seenBlocks = new WeakSet<Element>();

    candidates.forEach((el) => {
      if (!isNodeVisible(el)) return;
      if (el.closest('svg')) return;
      // Inspect direct non-whitespace text nodes inside this element
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent ?? '')
        .join(' ')
        .trim();

      if (!directText) return;

      const { sectionId, blockEl, isFixedOverlay } = getOwnerContext(el);

      // Measure actual rendered text glyph boxes using Range per direct text node
      const rectsForEl: { left: number; top: number; right: number; bottom: number }[] = [];
      el.childNodes.forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE) return;
        if (!node.textContent?.trim()) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const clientRects = range.getClientRects();
        for (let i = 0; i < clientRects.length; i += 1) {
          const clipped = getClippedRect(clientRects[i], el);
          if (clipped) rectsForEl.push(clipped);
        }
      });

      if (rectsForEl.length === 0) return;

      // Also track unique block containers cleanly; avoid counting sibling inline spans inside same heading
      if (el !== blockEl && el.tagName.toLowerCase() === 'span' && seenBlocks.has(blockEl)) {
        // Still allow comparing spans that are NOT part of same block against OTHER blocks!
      }
      seenBlocks.add(blockEl);

      // Merge per-element client rects into a tight box per line/range
      rectsForEl.forEach((rect) => {
        items.push({
          el,
          text: directText.slice(0, 50),
          sectionId,
          blockEl,
          isFixedOverlay,
          rect,
        });
      });
    });

    const overlaps: OverlapReport[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const a = items[i];
      for (let j = i + 1; j < items.length; j += 1) {
        const b = items[j];
        // Skip nested or same inline flow block (e.g., two spans inside same heading/paragraph/button)
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (a.blockEl === b.blockEl || a.blockEl.contains(b.blockEl) || b.blockEl.contains(a.blockEl)) {
          continue;
        }
        // Skip fixed banner vs scrolled main text if explicitly fixed notification? No! Flag overlaps too!

        const ix = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left));
        const iy = Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top));
        const area = ix * iy;

        if (area > 2) {
          overlaps.push({
            aText: a.text,
            aSection: a.sectionId,
            aRect: a.rect,
            bText: b.text,
            bSection: b.sectionId,
            bRect: b.rect,
            area: Math.round(area * 10) / 10,
          });
        }
      }
    }

    // Check for stuck large translucent overlays covering page content (ignore negative-z decorative backdrop layers like -z-10)
    const stuckOverlays: string[] = [];
    document.querySelectorAll('div, section').forEach((el) => {
      const st = window.getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) {
        return;
      }
      const parsedZ = Number.parseInt(st.zIndex, 10);
      if (Number.isFinite(parsedZ) && parsedZ < 0 && st.pointerEvents === 'none') {
        return;
      }
      if (st.position === 'fixed') {
        const r = el.getBoundingClientRect();
        const coverRatio = (r.width * r.height) / Math.max(1, vw * vh);
        if (coverRatio > 0.5 && el.getAttribute('role') !== 'dialog') {
          stuckOverlays.push(
            `${el.tagName}.${String(el.className).slice(0, 60)} (${Math.round(coverRatio * 100)}% viewport)`
          );
        }
      }
    });

    // Check sticky/pinned inactive elements remaining visible off-range or intersecting sibling cards
    const inactiveVisiblePinned: string[] = [];
    const visibleMonthCards: Array<{ idx: string; rect: DOMRect }> = [];
    document.querySelectorAll('[data-month-card]').forEach((card) => {
      const st = window.getComputedStyle(card);
      if (st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) return;
      const r = card.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= vh) return;
      visibleMonthCards.push({ idx: card.getAttribute('data-month-card') || '?', rect: r });
    });
    for (let i = 0; i < visibleMonthCards.length; i += 1) {
      for (let j = i + 1; j < visibleMonthCards.length; j += 1) {
        const c1 = visibleMonthCards[i];
        const c2 = visibleMonthCards[j];
        const ix = Math.max(
          0,
          Math.min(c1.rect.right, c2.rect.right) - Math.max(c1.rect.left, c2.rect.left)
        );
        const iy = Math.max(
          0,
          Math.min(c1.rect.bottom, c2.rect.bottom) - Math.max(c1.rect.top, c2.rect.top)
        );
        if (ix * iy > 2) {
          inactiveVisiblePinned.push(
            `month-card ${c1.idx} & ${c2.idx} overlap by ${Math.round(ix * iy)}px^2`
          );
        }
      }
    }

    return {
      scrollY: Math.round(scrollY),
      maxScroll: Math.round(maxScroll),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: vw,
      overlaps: overlaps.slice(0, 12),
      stuckOverlays,
      inactiveVisiblePinned,
    };
  });
}

test.describe('Landing page zero-overlap & readability audit (Task L1)', () => {
  for (const vp of VIEWPORTS) {
    for (const level of FUN_LEVELS) {
      test(`${vp.name} — Fun=${level}: 25% scroll steps zero overlap, zero overflow, AA contrast`, async ({
        browser,
      }) => {
        test.setTimeout(180_000);

        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.isMobile,
          hasTouch: vp.hasTouch,
          deviceScaleFactor: vp.isMobile ? 2 : 1,
        });
        const page = await context.newPage();

        await page.goto('/', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('section#home h1', { timeout: 25_000 });
        await page.waitForSelector('section#cta', { timeout: 25_000 });
        await page.waitForFunction(
          () => document.querySelectorAll('main section').length >= 9,
          undefined,
          { timeout: 25_000 }
        );
        await page.evaluate(() => document.fonts?.ready);
        await setFunLevel(page, level);
        await page.waitForTimeout(250);

        const vpDir = path.join(LANDING_SCREENSHOT_ROOT, vp.name);
        if (level === 'full') {
          fs.rmSync(vpDir, { recursive: true, force: true });
          fs.mkdirSync(vpDir, { recursive: true });
        }

        const totalMaxScroll = await page.evaluate(() =>
          Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        );
        const increment = Math.max(100, Math.round(vp.height * 0.25));
        const scrollPositions: number[] = [];
        for (let y = 0; y < totalMaxScroll; y += increment) {
          scrollPositions.push(y);
        }
        scrollPositions.push(totalMaxScroll);

        expect(
          scrollPositions.length,
          `${vp.name} Fun=${level} expected multi-screen landing page height (totalMaxScroll=${totalMaxScroll})`
        ).toBeGreaterThan(5);

        for (let stepIdx = 0; stepIdx < scrollPositions.length; stepIdx += 1) {
          const targetY = scrollPositions[stepIdx];
          await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), targetY);
          await page.waitForTimeout(140);

          const audit = await auditCurrentScrollFrame(page);

          expect(
            audit.scrollWidth,
            `${vp.name} Fun=${level} step=${stepIdx} (y=${audit.scrollY}) horizontal overflow: scrollWidth=${audit.scrollWidth} > innerWidth=${audit.innerWidth}`
          ).toBeLessThanOrEqual(audit.innerWidth);

          expect(
            audit.stuckOverlays,
            `${vp.name} Fun=${level} step=${stepIdx} (y=${audit.scrollY}) stuck overlays detected`
          ).toEqual([]);

          expect(
            audit.inactiveVisiblePinned,
            `${vp.name} Fun=${level} step=${stepIdx} (y=${audit.scrollY}) inactive/overlapping sticky cards`
          ).toEqual([]);

          expect(
            audit.overlaps,
            `${vp.name} Fun=${level} step=${stepIdx} (y=${audit.scrollY}) text overlap detected: ${JSON.stringify(audit.overlaps)}`
          ).toEqual([]);

          // Run WCAG AA color-contrast check across every viewport step in Full/Lite/Off
          const axeResults = await new AxeBuilder({ page })
            .withRules(['color-contrast'])
            .analyze();
          const contrastFailures = axeResults.violations.map((v) => ({
            id: v.id,
            nodes: v.nodes.slice(0, 20).map((n) => ({
              html: n.html.slice(0, 120),
              summary: n.failureSummary,
            })),
          }));
          expect(
            contrastFailures,
            `${vp.name} Fun=${level} step=${stepIdx} (y=${audit.scrollY}) WCAG AA color-contrast failures`
          ).toEqual([]);

          if (level === 'full') {
            await page.screenshot({
              path: path.join(vpDir, `step-${stepIdx}.png`),
              fullPage: false,
            });
          }
        }

        await context.close();
      });
    }
  }
});
