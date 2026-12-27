// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-Z5NYYX63F6
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

describe('BUG-09 shared RoadmapMetricsProvider, StreakProvider & single NotificationBell', () => {
  let vite;
  let AuthContext;
  let RoadmapMetricsProvider;
  let useRoadmapMetrics;
  let computeRoadmapMetricsValue;
  let getRoadmapMetricsComputeCount;
  let resetRoadmapMetricsComputeCount;
  let StreakProvider;
  let useStreakState;
  let useStreakActions;
  let TopNav;
  let MemoryRouter;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    const authMod = await vite.ssrLoadModule('/src/features/auth/useAuth.ts');
    const metricsMod = await vite.ssrLoadModule('/src/contexts/RoadmapMetricsContext.tsx');
    const streakMod = await vite.ssrLoadModule('/src/contexts/StreakContext.tsx');
    const bellMod = await vite.ssrLoadModule('/src/components/notifications/NotificationBell.tsx');

    AuthContext = authMod.AuthContext;
    RoadmapMetricsProvider = metricsMod.RoadmapMetricsProvider;
    useRoadmapMetrics = metricsMod.useRoadmapMetrics;
    computeRoadmapMetricsValue = metricsMod.computeRoadmapMetricsValue;
    getRoadmapMetricsComputeCount = metricsMod.getRoadmapMetricsComputeCount;
    resetRoadmapMetricsComputeCount = metricsMod.resetRoadmapMetricsComputeCount;
    StreakProvider = streakMod.StreakProvider;
    useStreakState = streakMod.useStreakState;
    useStreakActions = streakMod.useStreakActions;
    MemoryRouter = bellMod.NotificationBell;
  });

  after(async () => {
    await vite?.close();
  });

  it('computes metrics only once when shared across multiple consumers inside RoadmapMetricsProvider', () => {
    resetRoadmapMetricsComputeCount();

    function Consumer({ label }) {
      const metrics = useRoadmapMetrics();
      return React.createElement('span', { 'data-consumer': label }, String(metrics.overall.total));
    }

    const authValue = {
      user: null,
      profile: {
        uid: 'u1',
        email: 'test@example.com',
        displayName: 'Test',
        startDate: '2026-01-01',
        dailyTargetHours: 3.5,
        theme: 'light',
        createdAt: '2026-01-01',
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

    const tree = React.createElement(
      AuthContext.Provider,
      { value: authValue },
      React.createElement(
        RoadmapMetricsProvider,
        null,
        React.createElement(Consumer, { label: 'a' }),
        React.createElement(Consumer, { label: 'b' }),
        React.createElement(Consumer, { label: 'c' }),
        React.createElement(Consumer, { label: 'd' })
      )
    );

    const html = renderToString(tree);
    assert.match(html, /data-consumer="a"/);
    assert.match(html, /data-consumer="d"/);
    assert.equal(
      getRoadmapMetricsComputeCount(),
      1,
      'Expected computeRoadmapMetricsValue to run once across 4 consumers'
    );
  });

  it('computes complete week, month, dsa, streak, and hours summaries in computeRoadmapMetricsValue', () => {
    resetRoadmapMetricsComputeCount();
    const res = computeRoadmapMetricsValue({
      loading: false,
      startDate: '2026-01-01',
      dailyTargetHours: 4,
      weeks: [
        {
          id: 'w1',
          index: 1,
          month: 1,
          title: 'Week 1',
          theme: 'Foundations',
          startDate: '2026-01-01',
          endDate: '2026-01-07',
          status: 'In Progress',
          reflection: '',
        },
      ],
      tasks: [
        {
          id: 't1',
          weekId: 'w1',
          title: 'Task 1',
          order: 1,
          done: true,
          completedAt: '2026-01-02T10:00:00.000Z',
        },
        {
          id: 't2',
          weekId: 'w1',
          title: 'Task 2',
          order: 2,
          done: false,
          completedAt: null,
        },
      ],
      questions: [],
      projects: [],
      logs: [{ id: 'l1', weekId: 'w1', date: '2026-01-02', hoursStudied: 2.5, summary: 'Studied' }],
      now: new Date('2026-01-02T12:00:00.000Z'),
    });

    assert.equal(getRoadmapMetricsComputeCount(), 1);
    assert.equal(res.overall.total, 2);
    assert.equal(res.overall.done, 1);
    assert.equal(res.monthProgress[1].total, 2);
    assert.equal(res.hoursSummary.totalHours, 2.5);
  });

  it('mounts StreakProvider and renders NotificationBell button when authenticated', () => {
    const authValue = {
      user: { uid: 'u1', email: 'test@example.com', emailVerified: true, displayName: 'Test' },
      profile: null,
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

    function Probe() {
      const state = useStreakState();
      const actions = useStreakActions();
      return React.createElement('span', {
        'data-has-actions': String(typeof actions.togglePanel === 'function'),
        'data-bell-status': state.report.status,
      });
    }

    const NotificationBell = MemoryRouter;
    const html = renderToString(
      React.createElement(
        AuthContext.Provider,
        { value: authValue },
        React.createElement(
          RoadmapMetricsProvider,
          null,
          React.createElement(
            StreakProvider,
            null,
            React.createElement(NotificationBell),
            React.createElement(Probe)
          )
        )
      )
    );

    const bellMatches = html.match(/aria-label="Streak (?:notifications and report|alert:)/g) ?? [];
    assert.equal(bellMatches.length, 1, 'NotificationBell renders with StreakProvider context');
    assert.match(html, /data-has-actions="true"/);
  });
});
