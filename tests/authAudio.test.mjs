import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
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
});
