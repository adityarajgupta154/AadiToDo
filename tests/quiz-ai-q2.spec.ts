// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-SFYWBU4YDP
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_ROOT = path.resolve(process.cwd(), 'docs/screenshots/quiz-ai');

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

const MOCK_JS_AI_QUESTIONS = [
  {
    id: 'ai-streams-1',
    language: 'javascript',
    topicId: 'ai-javascript-streams-api',
    difficulty: 'easy',
    question: 'Which Web Streams API interface represents a source of streaming data you can read from?',
    options: ['ReadableStream', 'WritableStream', 'TransformStream', 'ByteLengthQueuingStrategy'],
    correctIndex: 0,
    explanation: 'ReadableStream models a source from which bytes or chunks can be consumed asynchronously.',
    aiGenerated: true,
    questionHash: '1111aaaa2222bbbb',
    verifiedExecution: false,
  },
  {
    id: 'ai-streams-2',
    language: 'javascript',
    topicId: 'ai-javascript-streams-api',
    difficulty: 'medium',
    question: 'What does pipeThrough() return when chaining a ReadableStream through a TransformStream?',
    options: [
      'A new ReadableStream with transformed chunks',
      'A Promise resolving to total bytes read',
      'The original WritableStream sink',
      'A Boolean indicating backpressure status',
    ],
    correctIndex: 0,
    explanation: 'pipeThrough() pipes a ReadableStream through a TransformStream and returns its readable side.',
    aiGenerated: true,
    questionHash: '3333cccc4444dddd',
    verifiedExecution: false,
  },
  {
    id: 'ai-streams-3',
    language: 'javascript',
    topicId: 'ai-javascript-streams-api',
    difficulty: 'easy',
    question: 'What is logged by reader semantics in this simple stream chunk accumulation?',
    code: 'const chunks = ["a", "b", "c"];\nconsole.log(chunks.join("-"));',
    codeLanguage: 'javascript',
    options: ['a-b-c', 'abc', 'a,b,c', 'undefined'],
    correctIndex: 0,
    explanation: 'Array.prototype.join("-") joins all chunks with a hyphen.',
    aiGenerated: true,
    questionHash: '5555eeee6666ffff',
    verifiedExecution: true,
  },
  {
    id: 'ai-streams-4',
    language: 'javascript',
    topicId: 'ai-javascript-streams-api',
    difficulty: 'medium',
    question: 'Why should you call reader.releaseLock() after finishing manual reads on a stream?',
    options: [
      'So another reader or pipe can acquire the stream later',
      'To delete already buffered network responses',
      'Because streams cannot be garbage collected otherwise',
      'To convert the stream into JSON synchronously',
    ],
    correctIndex: 0,
    explanation: 'Calling getReader() locks the ReadableStream until canceled or released via releaseLock().',
    aiGenerated: true,
    questionHash: '7777aaaa8888bbbb',
    verifiedExecution: false,
  },
  {
    id: 'ai-streams-5',
    language: 'javascript',
    topicId: 'ai-javascript-streams-api',
    difficulty: 'medium',
    question: 'Which method on Response exposes its HTTP body as a Web ReadableStream?',
    options: ['response.body', 'response.stream()', 'response.textReader()', 'response.pipeTo()'],
    correctIndex: 0,
    explanation: 'Fetch Response.body is a ReadableStream (or null if empty).',
    aiGenerated: true,
    questionHash: '9999cccc0000dddd',
    verifiedExecution: false,
  },
];

const MOCK_JAVA_AI_QUESTIONS = [
  {
    id: 'ai-java-refl-1',
    language: 'java',
    topicId: 'ai-java-reflection-api',
    difficulty: 'easy',
    question: 'Which class in java.lang acts as the entry point for Java Reflection metadata?',
    options: ['Class<?>', 'ObjectMapper', 'SystemClassLoader', 'MethodHandleFactory'],
    correctIndex: 0,
    explanation: 'java.lang.Class<T> provides runtime inspection methods for fields, constructors, and methods.',
    aiGenerated: true,
    questionHash: 'java1111aaaa2222',
  },
  {
    id: 'ai-java-refl-2',
    language: 'java',
    topicId: 'ai-java-reflection-api',
    difficulty: 'medium',
    question: 'Which Class method returns declared fields including private ones (excluding inherited)?',
    options: ['getDeclaredFields()', 'getFields()', 'getAllPrivateFields()', 'inspectFields()'],
    correctIndex: 0,
    explanation: 'getDeclaredFields() inspects all access modifiers on that specific class.',
    aiGenerated: true,
    questionHash: 'java3333bbbb4444',
  },
  {
    id: 'ai-java-refl-3',
    language: 'java',
    topicId: 'ai-java-reflection-api',
    difficulty: 'medium',
    question: 'What exception is thrown if you invoke a method reflectively and the target throws?',
    options: [
      'InvocationTargetException',
      'NoSuchMethodException',
      'ClassCastException',
      'NullPointerException',
    ],
    correctIndex: 0,
    explanation: 'Method.invoke() wraps exceptions thrown by the underlying target method in InvocationTargetException.',
    aiGenerated: true,
    questionHash: 'java5555cccc6666',
  },
  {
    id: 'ai-java-refl-4',
    language: 'java',
    topicId: 'ai-java-reflection-api',
    difficulty: 'easy',
    question: 'How do you obtain the Class object literal for String without an instance?',
    options: ['String.class', 'typeof String', 'Class.of("String")', 'new Class(String)'],
    correctIndex: 0,
    explanation: 'Using .class syntax retrieves the Class<?> literal at compile time.',
    aiGenerated: true,
    questionHash: 'java7777dddd8888',
  },
  {
    id: 'ai-java-refl-5',
    language: 'java',
    topicId: 'ai-java-reflection-api',
    difficulty: 'medium',
    question: 'Which flag must often be called before accessing a private field via reflection?',
    options: ['setAccessible(true)', 'unlockPrivate()', 'bypassSecurity()', 'enableRead(true)'],
    correctIndex: 0,
    explanation: 'AccessibleObject.setAccessible(true) suppresses default Java access control checks when permitted.',
    aiGenerated: true,
    questionHash: 'java9999eeee0000',
  },
];

async function installAiQuizMockRoutes(page: Page) {
  await page.route('**/src/lib/firebase.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    const getAuthFn = /export\s+(?:async\s+)?function\s+getFirebaseAuth\s*\([^)]*\)\s*\{/;
    if (!getAuthFn.test(body)) {
      throw new Error('Could not locate getFirebaseAuth in src/lib/firebase.ts');
    }
    body = body.replace(
      getAuthFn,
      (m) =>
        `${m}\n  if (typeof window !== 'undefined' && window.__q2MockAuthUser) return { currentUser: window.__q2MockAuthUser, onAuthStateChanged: () => () => {} };`
    );
    await route.fulfill({
      status: response.status(),
      contentType: 'application/javascript; charset=utf-8',
      body,
    });
  });

  await page.route('**/src/lib/firestoreService.ts*', async (route) => {
    const response = await route.fetch();
    let body = await response.text();

    const patches: Array<[RegExp, string]> = [
      [
        /function\s+subscribeSubcollection\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`,
      ],
      [
        /function\s+subscribeSingleDoc\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`,
      ],
      [
        /export\s+function\s+subscribeQuizAttempts\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`,
      ],
      [
        /export\s+function\s+subscribeQuizStats\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`,
      ],
      [
        /export\s+function\s+subscribeQuizUsage\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return () => {};`,
      ],
      [
        /export\s+async\s+function\s+recordCompletedQuizBatch\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1MockRecordQuiz) return window.__q1MockRecordQuiz(uid, input);`,
      ],
      [
        /export\s+async\s+function\s+getCachedAiQuiz\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q2GetCached) return window.__q2GetCached(uid, cacheKey);`,
      ],
      [
        /export\s+async\s+function\s+saveCachedAiQuiz\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q2SaveCached) return window.__q2SaveCached(uid, cacheDoc);`,
      ],
      [
        /export\s+async\s+function\s+submitQuizQuestionReport\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q2SubmitReport) return window.__q2SubmitReport(uid, input);`,
      ],
      [
        /export\s+async\s+function\s+saveAppPreferences\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1MockSavePrefs) return window.__q1MockSavePrefs(uid, patch);`,
      ],
      [
        /export\s+async\s+function\s+saveDailyQuests\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return;`,
      ],
      [
        /export\s+async\s+function\s+saveRewardsProfile\s*\([^)]*\)\s*\{/,
        `\n  if (typeof window !== 'undefined' && window.__q1DisableSync) return;`,
      ],
    ];

    for (const [pattern, injection] of patches) {
      if (!pattern.test(body)) {
        throw new Error(`Could not locate function matching ${pattern} in firestoreService.ts`);
      }
      body = body.replace(pattern, (m) => `${m}${injection}`);
    }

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
        if (
          st.display === 'none' ||
          st.visibility === 'hidden' ||
          parseFloat(st.opacity || '1') <= 0.05
        ) {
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
        const cx =
          ps.overflowX === 'hidden' ||
          ps.overflowX === 'clip' ||
          ps.overflowX === 'auto' ||
          ps.overflowX === 'scroll';
        const cy =
          ps.overflowY === 'hidden' ||
          ps.overflowY === 'clip' ||
          ps.overflowY === 'auto' ||
          ps.overflowY === 'scroll';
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

async function mountAiQuizTestApp(page: Page) {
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
    w.__q2Cache = new Map<string, Record<string, unknown>>();
    w.__q2Reports = [] as Record<string, unknown>[];
    w.__q2MockAuthUser = {
      uid: 'q2-test-user',
      email: 'adityarajguptacahs@gmail.com',
      getIdToken: async () => 'pw-test-id-token',
    };

    w.__q2GetCached = async (_uid: string, cacheKey: string) => {
      const m = w.__q2Cache as Map<string, Record<string, unknown>>;
      return m.get(cacheKey) ?? null;
    };
    w.__q2SaveCached = async (_uid: string, cacheDoc: Record<string, unknown>) => {
      const m = w.__q2Cache as Map<string, Record<string, unknown>>;
      m.set(String(cacheDoc.cacheKey), cacheDoc);
    };
    w.__q2SubmitReport = async (_uid: string, report: Record<string, unknown>) => {
      const list = w.__q2Reports as Record<string, unknown>[];
      const id = `rep-${list.length + 1}`;
      list.push({ id, ...report });
      return id;
    };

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
      quizUsage: {
        dateKey: new Date().toISOString().slice(0, 10),
        minuteBucket: Math.floor(Date.now() / 60_000),
        dailyCount: 2,
        minuteCount: 1,
        dailyLimit: 20,
        minuteLimit: 5,
        updatedAt: new Date().toISOString(),
      },
      loading: false,
      briefingOpen: false,
      quizModalOpen: false,
    });

    const host = document.createElement('div');
    host.id = 'q2-pw-host';
    document.body.innerHTML = '';
    document.body.appendChild(host);
    const root = createRoot(host);

    const authValue = {
      user: {
        uid: 'q2-test-user',
        email: 'adityarajguptacahs@gmail.com',
        emailVerified: true,
        displayName: 'Q2 Tester',
      },
      profile: {
        uid: 'q2-test-user',
        email: 'adityarajguptacahs@gmail.com',
        displayName: 'Q2 Tester',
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

for (const vp of VIEWPORTS) {
  test(`Task Q2 AI Topic Quiz, caching, reporting, error fallback & offline at ${vp.name}`, async ({
    browser,
  }) => {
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

    let apiCallCount = 0;
    let apiMode: 'ok' | 'busy' = 'ok';

    await page.route('**/api/generate-quiz*', async (route) => {
      apiCallCount += 1;
      const req = route.request();
      expect(req.method()).toBe('POST');
      expect(req.headers()['authorization']).toBe('Bearer pw-test-id-token');

      const body = JSON.parse(req.postData() || '{}') as {
        language?: string;
        topic?: string;
      };

      // Brief delay so AI loading screen renders deterministically for verification & screenshot
      await new Promise((r) => setTimeout(r, 350));

      if (apiMode === 'busy') {
        await route.fulfill({
          status: 429,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'AI abhi busy hai, thodi der baad try karo!',
            retryAfterSec: 45,
          }),
        });
        return;
      }

      if (body.language === 'java') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            questions: MOCK_JAVA_AI_QUESTIONS,
            dsaTopics: ['Array'],
            modelUsed: 'gemini-3.5-flash-lite',
            generatedAt: new Date().toISOString(),
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          questions: MOCK_JS_AI_QUESTIONS,
          dsaTopics: ['Queue', 'String', 'Array'],
          modelUsed: 'gemini-3.5-flash-lite',
          generatedAt: new Date().toISOString(),
          usage: { dailyCount: 3, dailyLimit: 20, minuteCount: 1, minuteLimit: 5 },
        }),
      });
    });

    await installAiQuizMockRoutes(page);
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('form', { timeout: 15_000 });
    await mountAiQuizTestApp(page);

    // 1) Open Topic Quiz -> JavaScript -> Type "Streams API" -> Generate with AI
    await page.getByTestId('start-topic-quiz-btn').click();
    await expect(page.getByTestId('quiz-step-language')).toBeVisible({ timeout: 10_000 });
    await page.getByTestId('quiz-lang-javascript').click();

    await expect(page.getByTestId('quiz-step-topic')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('quiz-ai-quota-badge')).toContainText('2/20 today');
    await page.getByTestId('quiz-topic-search-input').fill('Streams API');
    await expect(page.getByTestId('quiz-custom-topic-fallback')).toBeVisible();
    await expect(page.getByTestId('quiz-generate-ai-btn')).toBeVisible();
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '01-ai-custom-topic.png') });

    const generateClick = page.getByTestId('quiz-generate-ai-btn').click();
    await expect(page.getByTestId('quiz-ai-loading')).toBeVisible({ timeout: 3_000 });
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '02-ai-loading.png') });
    await generateClick;

    // 2) Verify 5 AI Questions, "AI Generated" badge & Report Question
    await expect(page.getByTestId('quiz-question-screen')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('quiz-ai-badge')).toContainText('AI Generated');
    expect(apiCallCount).toBe(1);

    await page.getByTestId('quiz-report-question-btn').click();
    await expect(page.getByTestId('quiz-report-reasons')).toBeVisible();
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '03-ai-question-and-report.png') });

    await page.getByTestId('quiz-report-reasons').getByRole('button', { name: 'Unclear phrasing' }).click();
    await expect(page.getByText('Question reported — thanks!')).toBeVisible({ timeout: 5_000 });
    await expect
      .poll(() =>
        page.evaluate(
          () => ((window as unknown as Record<string, unknown>).__q2Reports as unknown[]).length
        )
      )
      .toBe(1);

    for (let i = 0; i < 5; i += 1) {
      const qPrompt = ((await page.getByTestId('quiz-question-text').textContent()) ?? '').trim();
      const matched = MOCK_JS_AI_QUESTIONS.find((q) => qPrompt.includes(q.question));
      if (matched) {
        await page
          .locator('[role="radio"]', { hasText: matched.options[matched.correctIndex] })
          .first()
          .click();
      } else {
        await page.getByTestId('quiz-option-0').click();
      }
      await expect(page.getByTestId('quiz-explanation-box')).toBeVisible();
      await page.getByTestId('quiz-next-btn').click();
    }

    // 3) Result screen -> Lower AI XP cap (30 max) + Verified DSA cards
    await expect(page.getByTestId('quiz-result-screen')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('quiz-score-value')).toContainText('5/5', { timeout: 5_000 });
    await expect(page.getByTestId('quiz-result-screen')).toContainText('+30 XP');
    await expect(page.getByTestId('quiz-related-dsa-section')).toBeVisible();
    await expect(page.locator('[data-testid^="quiz-dsa-item-"]').first()).toBeVisible({
      timeout: 5_000,
    });
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '04-ai-result-and-dsa.png') });

    // 4) Cache hit check: re-running "Streams API" with Fresh AI OFF must NOT hit API again
    await page.getByTestId('quiz-new-quiz-btn').click();
    await page.getByTestId('quiz-lang-javascript').click();
    await page.getByTestId('quiz-topic-search-input').fill('Streams API');
    await page.getByTestId('quiz-generate-ai-btn').click();
    await expect(page.getByTestId('quiz-question-screen')).toBeVisible({ timeout: 10_000 });
    expect(apiCallCount).toBe(1);

    // Pause / abandon via discard so we can test Java + AI busy error fallback + Offline
    await page.getByTestId('close-topic-quiz-btn').click();
    await page.getByTestId('quiz-discard-btn').click();

    // 5) Java custom topic shows "AI-generated, verify if unsure" note
    await page.getByTestId('start-topic-quiz-btn').click();
    await page.getByTestId('quiz-lang-java').click();
    await page.getByTestId('quiz-topic-search-input').fill('Reflection API');
    await page.getByTestId('quiz-generate-ai-btn').click();
    await expect(page.getByTestId('quiz-question-screen')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('quiz-java-ai-note')).toContainText('AI-generated, verify if unsure');
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');

    await page.getByTestId('close-topic-quiz-btn').click();
    await page.getByTestId('quiz-discard-btn').click();

    // 6) Server 429 error state + fallback to nearest bank topic + Fresh AI toggle check
    apiMode = 'busy';
    await page.getByTestId('start-topic-quiz-btn').click();
    await page.getByTestId('quiz-lang-javascript').click();
    await page.getByTestId('quiz-fresh-ai-toggle').click();
    await expect(page.getByTestId('quiz-fresh-ai-toggle')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('quiz-topic-search-input').fill('Microtasks Custom Engine');
    await page.getByTestId('quiz-generate-ai-btn').click();

    await expect(page.getByTestId('quiz-ai-error-banner')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('quiz-ai-error-banner')).toContainText('AI abhi busy hai');
    await expect(page.getByTestId('quiz-ai-fallback-bank-btn')).toBeVisible();
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '05-ai-error-fallback.png') });

    await page.getByTestId('quiz-ai-fallback-bank-btn').click();
    await expect(page.getByTestId('quiz-step-difficulty')).toBeVisible({ timeout: 5_000 });

    // 7) Offline mode: AI blocked gracefully, offline bank quizzes still work seamlessly
    await page.getByRole('button', { name: 'Change topic' }).click();
    await expect(page.getByTestId('quiz-step-topic')).toBeVisible();

    await context.setOffline(true);
    await page.getByTestId('quiz-topic-search-input').fill('GraphQL Federation');
    await page.getByTestId('quiz-generate-ai-btn').click();
    await expect(page.getByTestId('quiz-ai-error-banner')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('quiz-ai-error-banner')).toContainText('Internet connection off hai');
    await auditOverlapAndOverflow(page, '[data-testid="topic-quiz-modal"]');
    await page.screenshot({ path: path.join(vpDir, '06-ai-offline-bank-ok.png') });

    // Clear search and start verified offline bank quiz ("Loops") while still offline
    await page.getByTestId('quiz-fresh-ai-toggle').click();
    await page.getByTestId('quiz-topic-search-input').fill('loops');
    await page.getByTestId('quiz-topic-js-loops').click();
    await page.getByTestId('quiz-begin-btn').click();
    await expect(page.getByTestId('quiz-question-screen')).toBeVisible({ timeout: 5_000 });
    await context.setOffline(false);

    expect(pageErrors, `Unexpected page errors: ${pageErrors.join(' | ')}`).toEqual([]);
    await context.close();
  });
}
