// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VV7LVM3U6S
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

const OUT_PATH = path.resolve(process.cwd(), process.argv[2] || 'docs/perf/before-metrics.json');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

function findLocalBrowser() {
  const candidates = [
    process.env.PW_CHROMIUM_PATH,
    'C:\\Users\\adity\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win64\\chrome.exe',
    'C:\\Users\\adity\\AppData\\Local\\ms-playwright\\chromium-1248\\chrome-win64\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

async function waitForHttp(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startViteServer(mode, port) {
  const args =
    mode === 'preview'
      ? ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort']
      : ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(port), '--strictPort'];
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    stdio: 'ignore',
    windowsHide: true,
  });
  return child;
}

function summarizeDistAndPrecache() {
  const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
  const chunks = [];
  if (fs.existsSync(distAssetsDir)) {
    for (const file of fs.readdirSync(distAssetsDir)) {
      if (!file.endsWith('.js') && !file.endsWith('.css')) continue;
      const full = path.join(distAssetsDir, file);
      const buf = fs.readFileSync(full);
      const gz = gzipSync(buf).length;
      chunks.push({
        file,
        rawKB: Number((buf.length / 1024).toFixed(2)),
        gzipKB: Number((gz / 1024).toFixed(2)),
      });
    }
  }
  chunks.sort((a, b) => b.gzipKB - a.gzipKB);

  let precacheCount = 0;
  let precacheKB = 0;
  const swPath = path.resolve(process.cwd(), 'dist/sw.js');
  if (fs.existsSync(swPath)) {
    const sw = fs.readFileSync(swPath, 'utf8');
    const urls = [...sw.matchAll(/url:\s*"([^"]+)"/g)].map((m) => m[1]);
    precacheCount = urls.length;
    for (const u of urls) {
      const p = path.resolve(process.cwd(), 'dist', u);
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        precacheKB += fs.statSync(p).size / 1024;
      }
    }
  }
  return {
    totalChunks: chunks.length,
    topChunks: chunks.slice(0, 22),
    entryJs: chunks.filter((c) => /^index-.*\.js$/.test(c.file)),
    entryCss: chunks.filter((c) => /^index-.*\.css$/.test(c.file)),
    precacheCount,
    precacheKB: Number(precacheKB.toFixed(1)),
  };
}

function analyzeTraceEvents(traceEvents) {
  let scriptingMs = 0;
  let renderingMs = 0;
  let paintingMs = 0;
  let forcedLayouts = 0;
  const longTasks = [];

  for (const ev of traceEvents) {
    const durMs = (ev.dur || 0) / 1000;
    if (ev.name === 'RunTask' && durMs > 50) {
      longTasks.push(Number(durMs.toFixed(1)));
    }
    if (ev.name === 'EvaluateScript' || ev.name === 'FunctionCall' || ev.name === 'v8.compile') {
      scriptingMs += durMs;
    } else if (ev.name === 'Layout' || ev.name === 'UpdateLayoutTree') {
      renderingMs += durMs;
      if (ev.args?.beginData?.stackTrace?.length || ev.args?.data?.stackTrace?.length) {
        forcedLayouts += 1;
      }
    } else if (ev.name === 'Paint' || ev.name === 'CompositeLayers') {
      paintingMs += durMs;
    }
  }

  let tbtMs = 0;
  for (const d of longTasks) {
    if (d > 50) tbtMs += d - 50;
  }

  return {
    scriptingMs: Number(scriptingMs.toFixed(1)),
    renderingMs: Number(renderingMs.toFixed(1)),
    paintingMs: Number(paintingMs.toFixed(1)),
    forcedLayouts,
    longTaskCountOver50: longTasks.length,
    longTaskOver100Count: longTasks.filter((d) => d > 100).length,
    maxLongTaskMs: longTasks.length ? Math.max(...longTasks) : 0,
    tbtMs: Number(tbtMs.toFixed(1)),
  };
}

function summarizeCpuProfile(profile) {
  if (!profile?.nodes?.length || !profile?.samples?.length) return [];
  const totalTimeUs = (profile.timeDeltas || []).reduce((a, b) => a + b, 0) || 1;
  const selfTimeByNode = new Map();
  const nodeMap = new Map(profile.nodes.map((n) => [n.id, n]));
  const deltas = profile.timeDeltas || [];
  for (let i = 0; i < profile.samples.length; i += 1) {
    const id = profile.samples[i];
    const dt = deltas[i] ?? 0;
    selfTimeByNode.set(id, (selfTimeByNode.get(id) || 0) + dt);
  }
  const byFn = new Map();
  for (const [id, us] of selfTimeByNode.entries()) {
    const node = nodeMap.get(id);
    const cf = node?.callFrame;
    if (!cf) continue;
    const fnName = cf.functionName || '(anonymous)';
    if (fnName === '(idle)' || fnName === '(program)') continue;
    const urlShort = (cf.url || '').split('/').pop() || 'native';
    const key = `${fnName} @ ${urlShort}`;
    byFn.set(key, (byFn.get(key) || 0) + us);
  }
  return [...byFn.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([fn, us]) => ({
      fn,
      selfMs: Number((us / 1000).toFixed(1)),
      pct: Number(((us * 100) / totalTimeUs).toFixed(1)),
    }));
}

async function injectTelemetryAndAuthMocks(page, withAuthMocks) {
  if (withAuthMocks) {
    await page.route('**/src/features/auth/useAuth.ts*', async (route) => {
      const response = await route.fetch();
      let body = await response.text();
      body = body.replace(
        /export\s+function\s+useAuth\s*\([^)]*\)\s*\{[\s\S]*?\}/,
        `export function useAuth() {
  if (typeof window !== 'undefined' && window.__p3MockAuth) {
    return window.__p3MockAuth();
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
      const syncFn = /export\s+function\s+useRoadmapSync\s*\([^)]*\)\s*\{/;
      body = body.replace(
        syncFn,
        (m) =>
          `${m}\n  if (typeof window !== 'undefined' && window.__p3InitStore) { window.__p3InitStore(); return; }`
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
      const hooks = [
        [
          /export\s+function\s+subscribeA2zProgress\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__p3SubA2zProgress) return window.__p3SubA2zProgress(uid, onData, onError);`,
        ],
        [
          /export\s+async\s+function\s+updateA2zItemProgress\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__p3UpdateA2zItem) return window.__p3UpdateA2zItem(uid, sectionId, itemId, patch);`,
        ],
        [
          /export\s+function\s+subscribeA2zSettings\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__p3SubA2zSettings) return window.__p3SubA2zSettings(uid, onData, onError);`,
        ],
        [
          /export\s+async\s+function\s+updateA2zSettings\s*\([^)]*\)\s*\{/,
          `if (typeof window !== 'undefined' && window.__p3UpdateA2zSettings) return window.__p3UpdateA2zSettings(uid, patch);`,
        ],
      ];
      for (const [re, inject] of hooks) {
        body = body.replace(re, (m) => `${m}\n  ${inject}`);
      }
      await route.fulfill({
        status: response.status(),
        contentType: 'application/javascript; charset=utf-8',
        body,
      });
    });
  }

  await page.addInitScript((mockAuthFlag) => {
    const w = window;
    // Web Vitals observers
    w.__p3Vitals = { fcpMs: 0, lcpMs: 0, cls: 0, longTasks: [] };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.name === 'first-contentful-paint') w.__p3Vitals.fcpMs = e.startTime;
        }
      }).observe({ type: 'paint', buffered: true });
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) w.__p3Vitals.lcpMs = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) w.__p3Vitals.cls += e.value || 0;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          w.__p3Vitals.longTasks.push(Number(e.duration.toFixed(1)));
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {
      // ignore unsupported
    }

    // Telemetry wrappers for Step 0 inventory: timers, rAFs, IntersectionObservers, event listeners
    const stats = {
      activeIntervals: new Set(),
      activeTimeouts: new Set(),
      activeRafs: new Set(),
      activeObservers: new Set(),
      eventListenersCount: 0,
      listenerMap: new WeakMap(),
    };
    w.__p3Telemetry = stats;

    const origSetInterval = window.setInterval.bind(window);
    const origClearInterval = window.clearInterval.bind(window);
    window.setInterval = (...args) => {
      const id = origSetInterval(...args);
      stats.activeIntervals.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      stats.activeIntervals.delete(id);
      return origClearInterval(id);
    };

    const origSetTimeout = window.setTimeout.bind(window);
    const origClearTimeout = window.clearTimeout.bind(window);
    window.setTimeout = (...args) => {
      const fn = args[0];
      const ms = args[1];
      let id;
      const wrapped = (...cbArgs) => {
        stats.activeTimeouts.delete(id);
        return typeof fn === 'function' ? fn(...cbArgs) : undefined;
      };
      id = origSetTimeout(wrapped, ms);
      stats.activeTimeouts.add(id);
      return id;
    };
    window.clearTimeout = (id) => {
      stats.activeTimeouts.delete(id);
      return origClearTimeout(id);
    };

    const origRaf = window.requestAnimationFrame.bind(window);
    const origCancelRaf = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      let id;
      id = origRaf((ts) => {
        stats.activeRafs.delete(id);
        cb(ts);
      });
      stats.activeRafs.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      stats.activeRafs.delete(id);
      return origCancelRaf(id);
    };

    const OrigIO = window.IntersectionObserver;
    if (OrigIO) {
      window.IntersectionObserver = class WrappedIO extends OrigIO {
        constructor(cb, opts) {
          super(cb, opts);
          stats.activeObservers.add(this);
        }
        disconnect() {
          stats.activeObservers.delete(this);
          super.disconnect();
        }
      };
    }

    const origAdd = EventTarget.prototype.addEventListener;
    const origRem = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (type, listener, opts) {
      stats.eventListenersCount += 1;
      return origAdd.call(this, type, listener, opts);
    };
    EventTarget.prototype.removeEventListener = function (type, listener, opts) {
      stats.eventListenersCount = Math.max(0, stats.eventListenersCount - 1);
      return origRem.call(this, type, listener, opts);
    };

    if (mockAuthFlag) {
      const TODAY = new Date().toISOString().slice(0, 10);
      const mockUser = { uid: 'p3-user', email: 'p3@example.com', displayName: 'Perf User' };
      const mockProfile = {
        uid: 'p3-user',
        displayName: 'Perf User',
        email: 'p3@example.com',
        startDate: TODAY,
        dailyTargetHours: 3.5,
        theme: 'light',
        roadmapVersion: 2,
        animationLevel: 'full',
        lastBriefingDate: TODAY,
        showDailyBriefing: false,
      };
      w.__p3MockAuth = () => ({
        user: mockUser,
        profile: mockProfile,
        loading: false,
        firebaseConfigured: true,
        isConfigured: true,
        signInWithEmail: async () => {},
        resetPassword: async () => false,
        loginWithGoogle: async () => {},
        loginWithEmail: async () => {},
        logout: async () => {},
        refreshProfile: async () => {},
      });
      const progData = {};
      let settingsData = { paceTargetPerWeek: 15, autoLogMode: 'never' };
      w.__p3SubA2zProgress = (_uid, onData) => {
        onData({ ...progData });
        return () => {};
      };
      w.__p3UpdateA2zItem = async (_uid, secId, itemId, patch) => {
        if (!progData[secId]) progData[secId] = { items: {} };
        progData[secId].items[itemId] = { ...(progData[secId].items[itemId] || {}), ...patch };
      };
      w.__p3SubA2zSettings = (_uid, onData) => {
        onData(settingsData);
        return () => {};
      };
      w.__p3UpdateA2zSettings = async (_uid, patch) => {
        settingsData = { ...settingsData, ...patch };
      };
      w.__p3InitStore = () => {
        void import('/src/store/useRoadmapStore.ts').then(({ useRoadmapStore }) => {
          const st = useRoadmapStore.getState();
          if (st.weeks.length > 0) return;
          st.setWeeks(
            Array.from({ length: 24 }, (_, idx) => ({
              id: `w${idx + 1}`,
              index: idx + 1,
              month: Math.ceil((idx + 1) / 4),
              title: `Week ${idx + 1}: Core Track`,
              theme: 'Foundations',
              startDate: TODAY,
              endDate: TODAY,
              status: idx === 0 ? 'In Progress' : 'Upcoming',
              reflection: '',
            }))
          );
          st.setTasks([
            {
              id: 'w1-t1',
              weekId: 'w1',
              title: 'Java Loops Practice',
              type: 'study',
              track: 'java',
              estMinutes: 45,
              order: 1,
              done: false,
              completedAt: null,
              notes: '',
              timeSpentMin: 0,
              resourceLink: '',
            },
          ]);
          st.setLeetcode([
            {
              id: 'lc-1',
              title: 'Two Sum',
              number: 1,
              link: 'https://leetcode.com/problems/two-sum/',
              difficulty: 'Easy',
              status: 'Solved',
              topicTags: ['Array'],
              attempts: 1,
              timeTakenMin: 15,
              complexity: 'O(n)',
              weekId: 'w1',
              solvedAt: TODAY,
              approachNotes: '',
            },
          ]);
          st.setProjects([]);
          st.setLogs([]);
          st.setResources([]);
          st.setBadges([]);
          st.setQuizAttempts([]);
          st.setQuizStats({});
          st.setTodayQuests(null);
          st.setFocusSessions([]);
          st.setRewards({
            id: 'summary',
            bonusXp: 0,
            freezeTokens: 1,
            freezeWeekKey: '2026-W50',
            frozenDateKeys: [],
            unlockedOutfits: ['classic'],
            lastCelebratedLevel: 1,
            updatedAt: new Date().toISOString(),
          });
          st.setSyncedUid(mockUser.uid);
          st.setLoading(false);
        });
      };
    }
  }, withAuthMocks);
}

async function profileRoute(browser, { url, name, withAuthMocks, throttleNetwork = true, captureScroll = false }) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await injectTelemetryAndAuthMocks(page, withAuthMocks);

  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  if (throttleNetwork) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
  }

  const networkRequests = [];
  page.on('response', async (res) => {
    const reqUrl = res.url();
    if (!reqUrl.startsWith('http://127.0.0.1')) return;
    const type = res.request().resourceType();
    let encodedBytes = 0;
    try {
      const headers = res.headers();
      encodedBytes = Number(headers['content-length'] || 0);
      if (!encodedBytes && (type === 'script' || type === 'stylesheet' || type === 'document')) {
        const body = await res.body().catch(() => null);
        if (body) encodedBytes = body.length;
      }
    } catch {
      // ignore
    }
    networkRequests.push({
      file: reqUrl.split('?')[0].split('/').pop() || '/',
      type,
      bytes: encodedBytes,
    });
  });

  const traceChunks = [];
  cdp.on('Tracing.dataCollected', (data) => {
    if (data?.value) traceChunks.push(...data.value);
  });

  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.start');
  await cdp.send('Tracing.start', {
    categories: 'devtools.timeline,disabled-by-default-devtools.timeline',
  });

  const navStart = Date.now();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(450);
  const loadMs = Date.now() - navStart;

  let scrollStats = null;
  if (captureScroll) {
    scrollStats = await page.evaluate(async () => {
      const frames = [];
      let rafId = 0;
      let last = performance.now();
      const tick = (now) => {
        frames.push(now - last);
        last = now;
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      const start = performance.now();
      while (performance.now() - start < 5000) {
        window.scrollBy(0, 220);
        await new Promise((r) => setTimeout(r, 90));
      }
      cancelAnimationFrame(rafId);
      const deltas = frames.slice(1);
      const totalDt = deltas.reduce((a, b) => a + b, 0) || 1;
      const droppedFrames = deltas.filter((d) => d > 25).length;
      return {
        avgFps: Math.round((deltas.length * 1000) / totalDt),
        frameCount: deltas.length,
        droppedFrames,
      };
    });
  }

  const traceDone = new Promise((resolve) => {
    cdp.once('Tracing.tracingComplete', resolve);
  });
  await cdp.send('Tracing.end');
  await traceDone;
  const { profile } = await cdp.send('Profiler.stop');

  const runtimeSnapshot = await page.evaluate(() => {
    const w = window;
    const t = w.__p3Telemetry;
    const v = w.__p3Vitals;
    const mem = performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null;
    const domNodes = document.querySelectorAll('*').length;
    const gsapTriggers = w.ScrollTrigger?.getAll ? w.ScrollTrigger.getAll().length : 0;
    return {
      fcpMs: Number((v?.fcpMs || 0).toFixed(0)),
      lcpMs: Number((v?.lcpMs || 0).toFixed(0)),
      cls: Number((v?.cls || 0).toFixed(4)),
      domLongTasks: v?.longTasks || [],
      activeIntervals: t?.activeIntervals?.size || 0,
      activeTimeouts: t?.activeTimeouts?.size || 0,
      activeRafs: t?.activeRafs?.size || 0,
      activeObservers: t?.activeObservers?.size || 0,
      eventListeners: t?.eventListenersCount || 0,
      gsapTriggers,
      domNodes,
      heapMB: mem,
    };
  });

  const jsFiles = networkRequests.filter((r) => r.type === 'script').map((r) => r.file);
  const totalBytes = networkRequests.reduce((s, r) => s + r.bytes, 0);
  const jsBytes = networkRequests.filter((r) => r.type === 'script').reduce((s, r) => s + r.bytes, 0);

  await context.close();
  return {
    name,
    url,
    loadMs,
    requestsCount: networkRequests.length,
    transferredKB: Number((totalBytes / 1024).toFixed(1)),
    jsTransferredKB: Number((jsBytes / 1024).toFixed(1)),
    jsFilesSample: jsFiles.slice(0, 35),
    trace: analyzeTraceEvents(traceChunks),
    topFunctions: summarizeCpuProfile(profile),
    runtime: runtimeSnapshot,
    scrollStats,
  };
}

async function runNavigationLeakAudit(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await injectTelemetryAndAuthMocks(page, true);
  await page.goto(`${baseUrl}/dashboard`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(300);

  const before = await page.evaluate(() => ({
    heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
    intervals: window.__p3Telemetry?.activeIntervals?.size || 0,
    observers: window.__p3Telemetry?.activeObservers?.size || 0,
    listeners: window.__p3Telemetry?.eventListenersCount || 0,
    domNodes: document.querySelectorAll('*').length,
  }));

  const routePaths = ['/roadmap', '/roadmap/a2z', '/dsa', '/practice', '/projects', '/analytics', '/log', '/week/1', '/settings', '/dashboard'];
  for (let i = 0; i < 50; i += 1) {
    const next = routePaths[i % routePaths.length];
    await page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, next);
    await page.waitForTimeout(45);
  }
  await page.waitForTimeout(400);

  const after = await page.evaluate(() => ({
    heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
    intervals: window.__p3Telemetry?.activeIntervals?.size || 0,
    observers: window.__p3Telemetry?.activeObservers?.size || 0,
    listeners: window.__p3Telemetry?.eventListenersCount || 0,
    domNodes: document.querySelectorAll('*').length,
  }));

  await context.close();
  return { before, after, navCount: 50 };
}

async function main() {
  const distSummary = summarizeDistAndPrecache();
  const executablePath = findLocalBrowser();
  const previewProc = startViteServer('preview', 4173);
  const devProc = startViteServer('dev', 4181);

  try {
    await Promise.all([
      waitForHttp('http://127.0.0.1:4173'),
      waitForHttp('http://127.0.0.1:4181'),
    ]);

    const browser = await chromium.launch({ executablePath, headless: true });
    try {
      // Production bundle audits (unauthenticated)
      const prodLogin = await profileRoute(browser, {
        name: 'login (prod 4x CPU + Slow 4G)',
        url: 'http://127.0.0.1:4173/login',
        withAuthMocks: false,
        throttleNetwork: true,
      });
      const prodLanding = await profileRoute(browser, {
        name: 'landing (prod 4x CPU + Slow 4G)',
        url: 'http://127.0.0.1:4173/',
        withAuthMocks: false,
        throttleNetwork: true,
      });

      // Warm up dev cache once cleanly
      const warmupCtx = await browser.newContext();
      const warmupPage = await warmupCtx.newPage();
      await injectTelemetryAndAuthMocks(warmupPage, true);
      await warmupPage.goto('http://127.0.0.1:4181/dashboard', { waitUntil: 'load', timeout: 90000 });
      await warmupPage.waitForTimeout(1200);
      await warmupPage.goto('http://127.0.0.1:4181/roadmap', { waitUntil: 'load', timeout: 90000 });
      await warmupPage.waitForTimeout(1200);
      await warmupPage.goto('http://127.0.0.1:4181/roadmap/a2z', { waitUntil: 'load', timeout: 90000 });
      await warmupPage.waitForTimeout(800);
      await warmupCtx.close();

      // Authenticated route audits (4x CPU)
      const authDashboard = await profileRoute(browser, {
        name: 'dashboard (auth 4x CPU)',
        url: 'http://127.0.0.1:4181/dashboard',
        withAuthMocks: true,
        throttleNetwork: false,
      });
      const authRoadmap = await profileRoute(browser, {
        name: 'roadmap (auth 4x CPU + 5s scroll)',
        url: 'http://127.0.0.1:4181/roadmap',
        withAuthMocks: true,
        throttleNetwork: false,
        captureScroll: true,
      });
      const authA2z = await profileRoute(browser, {
        name: 'a2z (auth 4x CPU + 5s scroll)',
        url: 'http://127.0.0.1:4181/roadmap/a2z',
        withAuthMocks: true,
        throttleNetwork: false,
        captureScroll: true,
      });
      const leakAudit = await runNavigationLeakAudit(browser, 'http://127.0.0.1:4181');

      const report = {
        generatedAt: new Date().toISOString(),
        distSummary,
        routes: {
          prodLogin,
          prodLanding,
          authDashboard,
          authRoadmap,
          authA2z,
        },
        leakAudit,
      };
      fs.writeFileSync(OUT_PATH, JSON.stringify(report, null, 2), 'utf8');
      console.log('Wrote perf report to', OUT_PATH);
      console.log(JSON.stringify({
        precacheCount: distSummary.precacheCount,
        precacheKB: distSummary.precacheKB,
        entryJs: distSummary.entryJs,
        prodLogin: { loadMs: prodLogin.loadMs, jsKB: prodLogin.jsTransferredKB, lcp: prodLogin.runtime.lcpMs, tbt: prodLogin.trace.tbtMs, cls: prodLogin.runtime.cls },
        prodLanding: { loadMs: prodLanding.loadMs, jsKB: prodLanding.jsTransferredKB, lcp: prodLanding.runtime.lcpMs, tbt: prodLanding.trace.tbtMs, cls: prodLanding.runtime.cls },
        authDashboard: { loadMs: authDashboard.loadMs, longTasks: authDashboard.trace.longTaskCountOver50, maxLt: authDashboard.trace.maxLongTaskMs, tbt: authDashboard.trace.tbtMs },
        authA2z: { loadMs: authA2z.loadMs, scrollFps: authA2z.scrollStats?.avgFps, dropped: authA2z.scrollStats?.droppedFrames, longTasks: authA2z.trace.longTaskCountOver50, maxLt: authA2z.trace.maxLongTaskMs },
        leakAudit,
      }, null, 2));
    } finally {
      await browser.close();
    }
  } finally {
    previewProc.kill('SIGKILL');
    devProc.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
