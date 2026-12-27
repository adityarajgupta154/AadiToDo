// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MMY7GQ246E
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

describe('Task U2 Motion Engine', () => {
  let vite;
  let detectAutoFunLevel;
  let resolveVariantsForLevel;
  let MotionProvider;
  let Reveal;

  before(async () => {
    vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });
    ({ detectAutoFunLevel } = await vite.ssrLoadModule('/src/motion/tokens.ts'));
    ({ resolveVariantsForLevel } = await vite.ssrLoadModule('/src/motion/variants.ts'));
    ({ MotionProvider } = await vite.ssrLoadModule('/src/motion/MotionProvider.tsx'));
    ({ Reveal } = await vite.ssrLoadModule('/src/motion/Reveal.tsx'));
  });

  after(async () => {
    await vite?.close();
  });

  it('detectAutoFunLevel prioritizes prefers-reduced-motion as off', () => {
    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: true,
        hardwareConcurrency: 16,
        deviceMemory: 16,
        saveData: false,
        measuredFps: 120,
      }),
      'off'
    );
  });

  it('detectAutoFunLevel selects lite on low CPU, low RAM, Save-Data, or <40 FPS', () => {
    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: false,
        hardwareConcurrency: 4,
        deviceMemory: 8,
        saveData: false,
        measuredFps: 60,
      }),
      'lite'
    );

    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 4,
        saveData: false,
        measuredFps: 60,
      }),
      'lite'
    );

    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 16,
        saveData: true,
        measuredFps: 60,
      }),
      'lite'
    );

    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 16,
        saveData: false,
        measuredFps: 34,
      }),
      'lite'
    );
  });

  it('detectAutoFunLevel selects full when hardware and FPS are healthy', () => {
    assert.equal(
      detectAutoFunLevel({
        prefersReducedMotion: false,
        hardwareConcurrency: 8,
        deviceMemory: 8,
        saveData: false,
        measuredFps: 60,
      }),
      'full'
    );
  });

  it('resolveVariantsForLevel turns animations static when off and lighter when lite', () => {
    const offFade = resolveVariantsForLevel('fadeUp', 'off');
    assert.equal(offFade.hidden.opacity, 1);
    assert.equal(offFade.hidden.y, 0);
    assert.equal(offFade.visible.transition.duration, 0);

    const liteFade = resolveVariantsForLevel('fadeUp', 'lite');
    const fullFade = resolveVariantsForLevel('fadeUp', 'full');
    assert.ok(liteFade.hidden.y < fullFade.hidden.y);
  });

  it('renders MotionProvider + Reveal cleanly on server', () => {
    const html = renderToString(
      React.createElement(
        MotionProvider,
        null,
        React.createElement(Reveal, { preset: 'scaleIn' }, React.createElement('span', null, 'U2 Ready'))
      )
    );
    assert.match(html, /U2 Ready/);
  });
});
