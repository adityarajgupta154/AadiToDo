// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-NXVS5BH6CK
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_ROOT = path.resolve(process.cwd(), 'docs/screenshots/quiz');

interface ViewportSpec {
  name: string;
  width: number;
  height: number;
  isMobile: boolean;
  hasTouch: boolean;
}

const VIEWPORTS: ViewportSpec[] = [
  { name: '390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: '1280x800', width: 1280, height: 800, isMobile: false, hasTouch: false },
];

async function installQuizMockRoutes(page: Page) {
  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    const subSubcol = /function\s+subscribeSubcollection\s*\([^)]*\)\s*\{/;
    const subSingle = /function\s+subscribeSingleDoc\s*\([^)]*\)\s*\{/;
    const subAttempts = /export\s+function\s+subscribeQuizAttempts\s*\([^)]*\)\s*\{/;
    const subStats = /export\s+function\s+subscribeQuizStats\s*\([^)]*\)\s*\{/;
    const recordQuiz = /export\s+async\s+function\s+recordCompletedQuizBatch\s*\([^)]*\)\s*\{/;
    const addLc = /export\s+async\s+function\s+addLeetCodeQuestion\s*\([^)]*\)\s*\{/;
    const updateLc = /export\s+async\s+function\s+updateLeetCodeQuestion\s*\([^)]*\)\s*\{/;
    const savePrefs = /export\s+async\s+function\s+saveAppPreferences\s*\([^)]*\)\s*\{/;
    const saveQuests = /export\s+async\s+function\s+saveDailyQuests\s*\([^)]*\)\s*\{/;
    const saveRewards = /export\s+async\s+function\s+saveRewardsProfile\s*\([^)]*\)\s*\{/;

    if (
      !subSubcol.test(body) ||
      !subSingle.test(body) ||
      !recordQuiz.test(body) ||
      !addLc.test(body)
    ) {
      throw new Error('Could not locate expected functions in firestoreService.ts');
    }

    body = body
      .replace(
        subSubcol,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`
      )
      .replace(
        subSingle,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`
      )
      .replace(
        subAttempts,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`
      )
      .replace(
        subStats,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`
      )
      .replace(
        recordQuiz,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1MockRecordQuiz) return window.__q1MockRecordQuiz(uid, input);`
      )
      .replace(
        addLc,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1MockAddLc) return window.__q1MockAddLc(uid, input);`
      )
      .replace(
        updateLc,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1MockUpdateLc) return window.__q1MockUpdateLc(uid, questionId, input);`
      )
      .replace(
        savePrefs,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1MockSavePrefs) return window.__q1MockSavePrefs(uid, patch);`
      )
      .replace(
        saveQuests,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return;`
      )
      .replace(
        saveRewards,
        (m) => `${m}\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return;`
      );

    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });
}

async function auditOverlapAndOverflow(page: Page, scopeSelector?: string) {
  const result = await page.evaluate(async (sel) => {
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollWidth = document.documentElement.scrollWidth;

    const root = sel ? document.querySelector(sel) : document.body;
    if (!root) return { scrollWidth, innerWidth: vw, overlaps: [] as string[] };

    const isVisible = (el: Element): boolean => {
      let cur: Element | null = el;
      while (cur && cur !== document.documentElement) {
        if (cur.getAttribute('aria-hidden') === 'true') return false;
        const st = window.getComputedStyle(cur);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity || '1') <= 0.05) {
          return false;
        }
        cur = cur.parentElement;
      }
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    const getClippedRect = (raw: DOMRect, el: Element) => {
      let left = Math.max(0, raw.left);
      let top = Math.max(0, raw.top);
      let right = Math.min(vw, raw.right);
      let bottom = Math.min(vh, raw.bottom);
      let p = el.parentElement;
      while (p && p !== document.body) {
        const ps = window.getComputedStyle(p);
        const cx = ps.overflowX === 'hidden' || ps.overflowX === 'clip' || ps.overflowX === 'auto' || ps.overflowX === 'scroll';
        const cy = ps.overflowY === 'hidden' || ps.overflowY === 'clip' || ps.overflowY === 'auto' || ps.overflowY === 'scroll';
        if (cx || cy) {
          const pr = p.getBoundingClientRect();
          if (cx) {
            left = Math.max(left, pr.left);
            right = Math.min(right, pr.right);
          }
          if (cy) {
            top = Math.max(top, pr.top);
            bottom = Math.min(bottom, pr.bottom);
          }
        }
        p = p.parentElement;
      }
      if (right - left <= 1 || bottom - top <= 1) return null;
      return { left, top, right, bottom };
    };

    const boxes: Array<{
      el: Element;
      block: Element;
      text: string;
      rect: { left: number; top: number; right: number; bottom: number };
    }> = [];

    root.querySelectorAll('h1, h2, h3, h4, p, span, a, button, li').forEach((el) => {
      if (!isVisible(el) || el.closest('svg') || el.closest('pre')) return;
      const direct = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent ?? '')
        .join(' ')
        .trim();
      if (!direct) return;
      const block = el.closest('h1, h2, h3, h4, p, li, a, button') || el;
      el.childNodes.forEach((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i += 1) {
          const clipped = getClippedRect(rects[i], el);
          if (clipped) {
            boxes.push({ el, block, text: direct.slice(0, 40), rect: clipped });
          }
        }
      });
    });

    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i += 1) {
      const a = boxes[i];
      for (let j = i + 1; j < boxes.length; j += 1) {
        const b = boxes[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        if (a.block === b.block || a.block.contains(b.block) || b.block.contains(a.block)) continue;
        const ix = Math.max(0, Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left));
        const iy = Math.max(0, Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top));
        if (ix * iy > 2) {
          overlaps.push(`"${a.text}" <-> "${b.text}" (${Math.round(ix * iy)}px²)`);
        }
      }
    }

    return { scrollWidth, innerWidth: vw, overlaps };
  }, scopeSelector);

  expect(result.scrollWidth, 'Horizontal page overflow detected').toBeLessThanOrEqual(
    result.innerWidth
  );
  expect(result.overlaps, `Text overlaps detected: ${result.overlaps.join('; ')}`).toEqual([]);
}

async function mountQuizTestApp(page: Page) {
  await page.evaluate(async () => {
    const [protectedSrc, mainSrc] = await Promise.all([
      fetch('/src/features/auth/ProtectedRoute.tsx').then((r) => r.text()),
      fetch('/src/main.tsx').then((r) => r.text()),
    ]);
    const reactUrl =
      /["']([^"']*\/deps\/react\.js[^"']*)["']/.exec(mainSrc)?.[1] ||
      /["']([^"']*\/deps\/react\.js[^"']*)["']/.exec(protectedSrc)?.[1] ||
      '/node_modules/.vite/deps/react.js';
    const domUrl =
      /["']([^"']*\/deps\/react-dom_client\.js[^"']*)["']/.exec(mainSrc)?.[1] ||
      '/node_modules/.vite/deps/react-dom_client.js';
    const routerUrl =
      /["']([^"']*\/deps\/react-router-dom\.js[^"']*)["']/.exec(protectedSrc)?.[1] ||
      '/node_modules/.vite/deps/react-router-dom.js';

    const ReactMod = await import(reactUrl);
    const React = ReactMod.default || ReactMod;
    const DomMod = await import(domUrl);
    const createRoot = DomMod.createRoot || DomMod.default?.createRoot;
    const RouterMod = await import(routerUrl);
    const MemoryRouter = RouterMod.MemoryRouter || RouterMod.default?.MemoryRouter;
    const Routes = RouterMod.Routes || RouterMod.default?.Routes;
    const Route = RouterMod.Route || RouterMod.default?.Route;

    const { AuthContext } = await import('/src/features/auth/useAuth.ts');
    const { MotionProvider } = await import('/src/motion/MotionProvider.tsx');
    const { ProtectedRoute } = await import('/src/features/auth/ProtectedRoute.tsx');
    const { ToastContainer } = await import('/src/components/ui/Toast.tsx');
    const { DashboardPage } = await import('/src/features/dashboard/DashboardPage.tsx');
    const { DsaPage } = await import('/src/features/dsa/DsaPage.tsx');
    const { AnalyticsPage } = await import('/src/features/analytics/AnalyticsPage.tsx');
    const { SettingsPage } = await import('/src/features/settings/SettingsPage.tsx');
    const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
    const { SEED_WEEKS, SEED_TASKS, KEY_PROJECTS, LEARNING_RESOURCES } = await import(
      '/src/data/roadmap.ts'
    );

    const w = window as unknown as Record<string, unknown>;
    w.__q1DisableSync = true;
    w.__q1MockSavePrefs = async () => {};
    w.__q1MockRecordQuiz = async (_uid: string, input: {
      attempt: Record<string, unknown>;
      nextTopicStats: Record<string, unknown>;
      countForStreak: boolean;
      dateKey: string;
    }) => {
      const id = `qa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const fullAttempt = {
        id,
        ...input.attempt,
        countedForStreak: input.countForStreak,
      };
      const st = useRoadmapStore.getState();
      useRoadmapStore.setState({
        quizAttempts: [fullAttempt as never, ...st.quizAttempts],
        quizStats: {
          ...st.quizStats,
          [String(input.nextTopicStats.topicId)]: input.nextTopicStats as never,
        },
        rewards: {
          id: 'summary',
          bonusXp: (st.rewards?.bonusXp ?? 0) + Number(input.attempt.xpEarned ?? 0),
          freezeTokens: st.rewards?.freezeTokens ?? 1,
          freezeWeekKey: st.rewards?.freezeWeekKey ?? '2026-W50',
          frozenDateKeys: st.rewards?.frozenDateKeys ?? [],
          unlockedOutfits: st.rewards?.unlockedOutfits ?? ['classic'],
          lastCelebratedLevel: st.rewards?.lastCelebratedLevel ?? 1,
          updatedAt: new Date().toISOString(),
        },
      });
      return id;
    };
    w.__q1MockAddLc = async (_uid: string, lcInput: Record<string, unknown>) => {
      const id = `lc-${Date.now()}`;
      const st = useRoadmapStore.getState();
      useRoadmapStore.setState({
        leetcode: [{ id, ...lcInput } as never, ...st.leetcode],
      });
      return id;
    };
    w.__q1MockUpdateLc = async (_uid: string, qId: string, lcInput: Record<string, unknown>) => {
      const st = useRoadmapStore.getState();
      useRoadmapStore.setState({
        leetcode: st.leetcode.map((q) => (q.id === qId ? ({ ...q, ...lcInput } as never) : q)),
      });
    };

    const today = new Date();
    const fmt = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };
    const start = new Date(today);
    start.setDate(start.getDate() - 3);

    const weeks = SEED_WEEKS.map((wk, idx) => {
      const s = new Date(start);
      s.setDate(start.getDate() + idx * 7);
      const e = new Date(s);
      e.setDate(s.getDate() + 6);
      return {
        ...wk,
        startDate: fmt(s),
        endDate: fmt(e),
        status: idx === 0 ? 'In Progress' : 'Upcoming',
        reflection: '',
      };
    });

    const tasks = SEED_TASKS.map((t) => ({
      ...t,
      done: false,
      completedAt: null,
      notes: '',
      timeSpentMin: 0,
      resourceLink: '',
    }));

    const projects = KEY_PROJECTS.map((p) => ({
      ...p,
      status: 'Not Started',
      milestones: (p.defaultMilestones || []).map((title: string, mi: number) => ({
        id: `${p.id}-ms-${mi + 1}`,
        title,
        done: false,
      })),
      githubLink: '',
      liveLink: '',
    }));

    useRoadmapStore.setState({
      weeks: weeks as never[],
      tasks: tasks as never[],
      leetcode: [],
      projects: projects as never[],
      logs: [],
      resources: LEARNING_RESOURCES.map((r, i) => ({ ...r, id: `r-${i}` })) as never[],
      badges: [],
      quizAttempts: [],
      quizStats: {},
      loading: false,
      briefingOpen: false,
      quizModalOpen: false,
    });

    const host = document.createElement('div');
    host.id = 'q1-pw-host';
    document.body.innerHTML = '';
    document.body.appendChild(host);
    const root = createRoot(host);

    const authValue = {
      user: {
        uid: 'q1-test-user',
        email: 'adityarajguptacahs@gmail.com',
        emailVerified: true,
        displayName: 'Q1 Tester',
      },
      profile: {
        uid: 'q1-test-user',
        email: 'adityarajguptacahs@gmail.com',
        displayName: 'Q1 Tester',
        startDate: fmt(start),
        dailyTargetHours: 3.5,
        theme: 'light',
        roadmapVersion: 2,
        showDailyBriefing: false,
        lastBriefingDate: fmt(today),
        createdAt: fmt(start),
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
    };

    root.render(
      React.createElement(
        AuthContext.Provider,
        { value: authValue as never },
        React.createElement(
          MotionProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/dashboard'] },
            React.createElement(
              Routes,
              null,
              React.createElement(
                Route,
                { element: React.createElement(ProtectedRoute) },
                React.createElement(Route, {
                  path: '/dashboard',
                  element: React.createElement(DashboardPage),
                }),
                React.createElement(Route, {
                  path: '/dsa',
                  element: React.createElement(DsaPage),
                }),
                React.createElement(Route, {
                  path: '/analytics',
                  element: React.createElement(AnalyticsPage),
                }),
                React.createElement(Route, {
                  path: '/settings',
                  element: React.createElement(SettingsPage),
                })
              )
            )
          ),
          React.createElement(ToastContainer)
        )
      )
    );
  });
}

async function completeFiveQuestionQuiz(page: Page, captureQuestionShot?: string) {
  for (let qIdx = 0; qIdx < 5; qIdx += 1) {
    await expect(page.getByTestId('quiz-question-screen')).toBeVisible({ timeout: 10_000 });
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');

    if (qIdx === 0 && captureQuestionShot) {
      await page.screenshot({ path: captureQuestionShot });
    }

    if (qIdx === 0) {
      // Verify keyboard navigation shortcut '1'
      await page.keyboard.press('1');
    } else {
      await page.getByTestId('quiz-option-0').click();
    }

    await expect(page.getByTestId('quiz-explanation-box')).toBeVisible({ timeout: 5_000 });
    if (qIdx === 0) {
      await page.keyboard.press('Enter');
    } else {
      await page.getByTestId('quiz-next-btn').click();
    }
  }
  await expect(page.getByTestId('quiz-result-screen')).toBeVisible({ timeout: 10_000 });
}

for (const vp of VIEWPORTS) {
  test(`Task Q1 E2E Topic Quiz flow at ${vp.name}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const vpDir = path.join(SCREENSHOT_ROOT, vp.name);
    fs.mkdirSync(vpDir, { recursive: true });

    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
    });
    const page = await context.newPage();
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installQuizMockRoutes(page);
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });
    await mountQuizTestApp(page);

    // 1) Today's Plan entry point visible
    const quizCard = page.getByTestId('today-topic-quiz-card');
    await expect(quizCard).toBeVisible({ timeout: 15_000 });
    await expect(quizCard).toContainText('Aaj ka topic test karo');
    await auditOverlapAndOverflow(page, '[data-testid="today-topic-quiz-card"]');
    await quizCard.scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(vpDir, '00-today-plan-quiz-card.png') });

    // 2) Open Topic Quiz -> Choose Java -> Search "loop" -> Loops -> Difficulty -> 5 Questions -> Result + DSA
    await page.getByTestId('start-topic-quiz-btn').click();
    await expect(page.getByTestId('quiz-step-language')).toBeVisible({ timeout: 10_000 });
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '01-language-choice.png') });

    await page.getByTestId('quiz-lang-java').click();
    await expect(page.getByTestId('quiz-step-topic')).toBeVisible({ timeout: 5_000 });
    await page.getByTestId('quiz-topic-search-input').fill('loop');
    await expect(page.getByTestId('quiz-topic-java-loops')).toBeVisible();
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '02-topic-picker.png') });

    await page.getByTestId('quiz-topic-java-loops').click();
    await expect(page.getByTestId('quiz-step-difficulty')).toBeVisible();
    await page.screenshot({ path: path.join(vpDir, '03-difficulty.png') });

    await page.getByTestId('quiz-begin-btn').click();
    await completeFiveQuestionQuiz(page, path.join(vpDir, '04-quiz-question.png'));

    // Result & DSA verification
    await expect(page.getByTestId('quiz-score-value')).toBeVisible();
    await expect(page.getByTestId('quiz-related-dsa-section')).toBeVisible();
    await expect(page.getByTestId('quiz-related-dsa-section')).toContainText('Java');
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '05-result-and-dsa.png') });

    // Add first recommended DSA problem to tracker via DsaFormModal
    const firstDsaItem = page.locator('[data-testid^="quiz-dsa-item-"]').first();
    const firstDsaSlug = (await firstDsaItem.getAttribute('data-testid'))?.replace('quiz-dsa-item-', '') ?? '';
    const firstDsaTitle = ((await firstDsaItem.locator('.font-display').textContent()) ?? '').trim();
    const firstAddBtn = firstDsaItem.locator('[data-testid^="quiz-add-dsa-"]');
    await expect(firstAddBtn).toBeVisible();
    await firstAddBtn.click();
    await expect(page.getByRole('button', { name: /Save|Add Question/i }).first()).toBeVisible({
      timeout: 5_000,
    });
    await page.getByRole('button', { name: /Save|Add Question/i }).first().click();

    await expect
      .poll(() =>
        page.evaluate(async () => {
          const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
          return useRoadmapStore.getState().leetcode.length;
        })
      )
      .toBe(1);

    // 3) Start New Quiz -> JavaScript -> Closures
    await page.getByTestId('quiz-new-quiz-btn').click();
    await page.getByTestId('quiz-lang-javascript').click();
    await page.getByTestId('quiz-topic-search-input').fill('closures');
    await expect(page.getByTestId('quiz-topic-js-closures')).toBeVisible();
    await page.getByTestId('quiz-topic-js-closures').click();
    await page.getByTestId('quiz-begin-btn').click();
    await completeFiveQuestionQuiz(page);
    await expect(page.getByTestId('quiz-related-dsa-section')).toContainText('JavaScript');
    await page.screenshot({ path: path.join(vpDir, '06-js-closures-result.png') });

    // 4) Unknown custom topic friendly message
    await page.getByTestId('quiz-new-quiz-btn').click();
    await page.getByTestId('quiz-lang-java').click();
    await page.getByTestId('quiz-topic-search-input').fill('Quantum Blockchain');
    await expect(page.getByTestId('quiz-custom-topic-fallback')).toBeVisible();
    await expect(page.getByTestId('quiz-generate-ai-btn')).toBeVisible();
    await expect(page.getByTestId('quiz-custom-topic-fallback')).toContainText('Needs internet');
    await page.screenshot({ path: path.join(vpDir, '07-custom-topic-fallback.png') });

    // Close modal -> Verify Daily Quest "Quiz done" + Analytics mastery + DSA page
    await page.getByTestId('close-topic-quiz-btn').click();
    await expect(page.getByTestId('quest-item-quiz')).toContainText('1/1');

    // Navigate to DSA page (desktop TopNav or mobile BottomTabBar) and confirm added problem rendered cleanly
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    const mobileNav = page.getByRole('navigation', { name: 'Mobile navigation' });
    const dsaLink = page.getByRole('link', { name: /^DSA/i }).first();
    if (await dsaLink.isVisible().catch(() => false)) {
      await dsaLink.click();
      if (firstDsaTitle) {
        await expect(page.getByText(firstDsaTitle).first()).toBeVisible({ timeout: 5_000 });
      }
      await expect
        .poll(() =>
          page.evaluate(async (slug) => {
            const { useRoadmapStore } = await import('/src/store/useRoadmapStore.ts');
            return useRoadmapStore
              .getState()
              .leetcode.some((q) => (q.link || '').toLowerCase().includes(slug));
          }, firstDsaSlug)
        )
        .toBe(true);
    }

    // Navigate to Analytics via desktop header or mobile More drawer and check mastery card
    const analyticsLink = page.getByRole('link', { name: /Analytics/i }).first();
    if (!(await analyticsLink.isVisible().catch(() => false))) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      const moreBtn = mobileNav.getByRole('button', { name: /More/i });
      if (await moreBtn.isVisible().catch(() => false)) {
        await moreBtn.click();
      }
    }
    await expect(analyticsLink).toBeVisible({ timeout: 5_000 });
    await analyticsLink.click();
    await expect(page.getByTestId('analytics-topic-mastery')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('mastery-topic-java-loops')).toBeVisible();
    await expect(page.getByTestId('mastery-topic-js-closures')).toBeVisible();
    await auditOverlapAndOverflow(page, '[data-testid="analytics-topic-mastery"]');
    await page.getByTestId('analytics-topic-mastery').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(vpDir, '08-analytics-mastery.png') });

    expect(pageErrors, `Unexpected runtime page errors: ${pageErrors.join(' | ')}`).toEqual([]);
    await context.close();
  });
}
