// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-3DSFQQHMTH
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isChunkLoadError } from '../src/utils/lazyWithRetry.ts';

describe('lazyWithRetry error classification', () => {
  it('matches Vite and browser dynamic module fetch errors cleanly', () => {
    assert.equal(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://aadi-to-do.vercel.app/assets/DashboardPage-T5ol1Umt.js'
        )
      ),
      true
    );
    assert.equal(isChunkLoadError(new Error('Importing a module script failed.')), true);
    assert.equal(isChunkLoadError('Loading chunk 12 failed (ChunkLoadError)'), true);
  });

  it('ignores non-chunk application runtime errors', () => {
    assert.equal(isChunkLoadError(new Error('Cannot read properties of undefined')), false);
    assert.equal(isChunkLoadError('permission-denied'), false);
    assert.equal(isChunkLoadError(null), false);
  });
});
