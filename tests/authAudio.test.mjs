// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-22JKHHI6H2
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { TASK_COMPLETE_SOUND } from '../src/lib/audio.ts';
import {
  formatFirebaseAuthErrorCode,
  resolveAuthSoundConfig,
  shouldPlayWrongPasswordSound,
} from '../src/features/auth/authErrors.ts';

describe('BUG-07 auth error-code to sound mapping & audio config', () => {
  it('plays wrong-password sound for credential errors and auth/too-many-requests', () => {
    for (const code of [
      'auth/invalid-credential',
      'auth/wrong-password',
      'auth/user-not-found',
      'auth/too-many-requests',
    ]) {
      assert.equal(shouldPlayWrongPasswordSound(code), true, `Expected sound for ${code}`);
    }
  });

  it('does not play wrong-password sound for unrelated or missing error codes', () => {
    for (const code of [
      'auth/network-request-failed',
      'auth/operation-not-allowed',
      'permission-denied',
      '',
      null,
      undefined,
    ]) {
      assert.equal(shouldPlayWrongPasswordSound(code), false);
    }
  });

  it('formats auth/too-many-requests clearly as Too many attempts, try later.', () => {
    assert.equal(
      formatFirebaseAuthErrorCode('auth/too-many-requests'),
      'Too many attempts, try later.'
    );
    assert.equal(formatFirebaseAuthErrorCode('permission-denied'), 'This app is private.');
  });

  it('respects playSound toggle and explicit volume including 0 (mute)', () => {
    assert.deepEqual(resolveAuthSoundConfig({ playSound: false, volume: 0.9 }), {
      enabled: false,
      volume: 0.9,
    });
    assert.deepEqual(resolveAuthSoundConfig({ playSound: true, volume: 0 }), {
      enabled: false,
      volume: 0,
    });
    assert.deepEqual(resolveAuthSoundConfig({ playSound: true, volume: 0.45 }), {
      enabled: true,
      volume: 0.45,
    });
    assert.deepEqual(resolveAuthSoundConfig(undefined), {
      enabled: true,
      volume: 0.85,
    });
  });

  it('configures TASK_COMPLETE_SOUND to the existing shabas-beta.mp3 asset', () => {
    assert.equal(TASK_COMPLETE_SOUND.url, '/sounds/shabas-beta.mp3');
    const mp3Path = path.resolve(process.cwd(), 'public', 'sounds', 'shabas-beta.mp3');
    assert.equal(fs.existsSync(mp3Path), true);
    assert.ok(fs.statSync(mp3Path).size > 1000);
  });
});
