// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QYJZMPFSSL
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISMISS_TTL_MS,
  DISMISSED_UNTIL_KEY,
  LEGACY_INSTALL_KEYS,
  NEVER_SHOW_KEY,
  consumeDeferredInstallPrompt,
  detectInstalledFromEnv,
  getPwaInstallSnapshot,
  migrateLegacyInstallStorage,
  readDismissState,
  setDeferredInstallPromptForTest,
} from '../src/lib/pwaInstallStore.ts';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

test('detectInstalledFromEnv derives state purely from runtime environment', () => {
  assert.equal(
    detectInstalledFromEnv({
      matchMediaStandalone: false,
      matchMediaFullscreen: false,
      navigatorStandalone: false,
      referrer: 'https://google.com',
    }),
    false
  );

  assert.equal(
    detectInstalledFromEnv({
      matchMediaStandalone: true,
      matchMediaFullscreen: false,
      navigatorStandalone: false,
      referrer: '',
    }),
    true
  );

  assert.equal(
    detectInstalledFromEnv({
      matchMediaStandalone: false,
      matchMediaFullscreen: true,
      navigatorStandalone: false,
      referrer: '',
    }),
    true
  );

  assert.equal(
    detectInstalledFromEnv({
      matchMediaStandalone: false,
      matchMediaFullscreen: false,
      navigatorStandalone: true,
      referrer: '',
    }),
    true
  );

  assert.equal(
    detectInstalledFromEnv({
      matchMediaStandalone: false,
      matchMediaFullscreen: false,
      navigatorStandalone: false,
      referrer: 'android-app://com.android.chrome',
    }),
    true
  );
});

test('migrateLegacyInstallStorage deletes all legacy permanent/visit flags', () => {
  const initial = Object.fromEntries(LEGACY_INSTALL_KEYS.map((k) => [k, 'true']));
  initial.unrelatedKey = 'keep-me';
  const storage = createMemoryStorage(initial);

  migrateLegacyInstallStorage(storage);

  for (const key of LEGACY_INSTALL_KEYS) {
    assert.equal(storage.getItem(key), null, `Expected legacy key ${key} to be deleted`);
  }
  assert.equal(storage.getItem('unrelatedKey'), 'keep-me');
});

test('readDismissState respects 3-day TTL and clears expired timestamps automatically', () => {
  const now = 1_700_000_000_000;
  const activeUntil = now + DISMISS_TTL_MS;
  const storage = createMemoryStorage({
    [DISMISSED_UNTIL_KEY]: String(activeUntil),
  });

  const active = readDismissState(storage, now + 1_000);
  assert.equal(active.isSuppressed, true);
  assert.equal(active.neverShow, false);
  assert.equal(active.dismissedUntil, activeUntil);

  const expired = readDismissState(storage, activeUntil + 1);
  assert.equal(expired.isSuppressed, false);
  assert.equal(expired.dismissedUntil, null);
  assert.equal(storage.getItem(DISMISSED_UNTIL_KEY), null);
});

test('readDismissState respects reversible neverShow flag', () => {
  const storage = createMemoryStorage({ [NEVER_SHOW_KEY]: 'true' });
  const state = readDismissState(storage, Date.now());
  assert.equal(state.neverShow, true);
  assert.equal(state.isSuppressed, true);
});

test('consumeDeferredInstallPrompt clears single-use event on both accepted and dismissed outcomes', async () => {
  let promptCalls = 0;
  const acceptedEvent = new Event('beforeinstallprompt');
  Object.assign(acceptedEvent, {
    prompt: async () => {
      promptCalls += 1;
    },
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });

  setDeferredInstallPromptForTest(acceptedEvent);
  assert.ok(getPwaInstallSnapshot().deferredPrompt);

  const acceptedOutcome = await consumeDeferredInstallPrompt();
  assert.equal(acceptedOutcome, 'accepted');
  assert.equal(promptCalls, 1);
  assert.equal(getPwaInstallSnapshot().deferredPrompt, null);
  assert.equal(getPwaInstallSnapshot().sessionInstalled, true);

  // Subsequent call without a fresh beforeinstallprompt is safely 'unavailable'
  const secondCall = await consumeDeferredInstallPrompt();
  assert.equal(secondCall, 'unavailable');

  // Fresh event after uninstall / dismissal clears cleanly too
  const dismissedEvent = new Event('beforeinstallprompt');
  Object.assign(dismissedEvent, {
    prompt: async () => {
      promptCalls += 1;
    },
    userChoice: Promise.resolve({ outcome: 'dismissed' }),
  });
  setDeferredInstallPromptForTest(dismissedEvent);
  assert.equal(getPwaInstallSnapshot().sessionInstalled, false);

  const dismissedOutcome = await consumeDeferredInstallPrompt();
  assert.equal(dismissedOutcome, 'dismissed');
  assert.equal(promptCalls, 2);
  assert.equal(getPwaInstallSnapshot().deferredPrompt, null);
});
