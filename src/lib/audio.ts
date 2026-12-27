// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-LS5GW65CST
import type { StreakSoundMode } from '@/types';

export interface StreakSoundTrack {
  id: string;
  label: string;
  url: string;
}

export const STREAK_SOUNDS: StreakSoundTrack[] = [
  { id: 'cidabhi', label: 'CID Abhi', url: '/sounds/cidabhi.mp3' },
  { id: 'cid-jhonny-sinc', label: 'CID Johnny', url: '/sounds/cid-jhonny-sinc.mp3' },
  { id: 'ayye-materch-d', label: 'Ayye Alert', url: '/sounds/ayye-materch-d.mp3' },
  {
    id: 'nikal-jao',
    label: 'Nikal Jao',
    url: '/sounds/nikal-jao-mere-lo-e-ke-samne-se_y19lYpE.mp3',
  },
  {
    id: 'lodu-lalit',
    label: 'Mirzapur Lalit',
    url: '/sounds/lodu-lalit-mirzapur-2-trim.mp3',
  },
];

export const SHABAS_SOUND: StreakSoundTrack = {
  id: 'shabas-beta',
  label: 'Shabas Beta',
  url: '/sounds/shabas-beta.mp3',
};

export const SIGNIN_SOUND: StreakSoundTrack = {
  id: 'carryminati',
  label: 'CarryMinati',
  url: '/sounds/carryminati.mp3',
};

export const WRONG_PASSWORD_SOUND: StreakSoundTrack = {
  id: 'nikal-lavde',
  label: 'Wrong Password Alert',
  url: '/sounds/nikal-lavde.mp3',
};

export const TASK_COMPLETE_SOUND: StreakSoundTrack = {
  id: 'shabas-beta',
  label: 'Task Complete',
  url: '/sounds/shabas-beta.mp3',
};

export const STREAK_SOUND_URL = STREAK_SOUNDS[0].url;

export type AudioStatus = 'idle' | 'ready' | 'missing' | 'blocked';

export interface AudioStateSnapshot {
  status: AudioStatus;
  unlocked: boolean;
  playing: boolean;
  currentTrackId: string | null;
  currentTrackLabel: string | null;
  missingTrackIds: string[];
  errorMessage: string | null;
}

type AudioListener = (snap: AudioStateSnapshot) => void;

const listeners = new Set<AudioListener>();
const audioElements = new Map<string, HTMLAudioElement>();
const missingTracks = new Set<string>();
const verifiedTracks = new Set<string>();
const inFlightChecks = new Map<string, Promise<boolean>>();

let activeAudio: HTMLAudioElement | null = null;
let audioCtx: AudioContext | null = null;
let preloadPromise: Promise<boolean> | null = null;
let signInBufferPromise: Promise<boolean> | null = null;
let wrongPasswordBufferPromise: Promise<boolean> | null = null;
let taskCompleteBufferPromise: Promise<boolean> | null = null;
const authAudioBuffers = new Map<string, ArrayBuffer>();
const authDecodedBuffers = new Map<string, AudioBuffer>();
let activeBufferSource: AudioBufferSourceNode | null = null;
let lastSignInPlayedAt = 0;
let lastWrongPasswordPlayedAt = 0;
let lastTaskCompletePlayedAt = 0;
let lastPlayedId: string | null = null;
let lastPraiseAt = 0;

let state: AudioStateSnapshot = {
  status: 'idle',
  unlocked: false,
  playing: false,
  currentTrackId: null,
  currentTrackLabel: null,
  missingTrackIds: [],
  errorMessage: null,
};

function notify() {
  for (const fn of listeners) {
    fn({ ...state, missingTrackIds: Array.from(missingTracks) });
  }
}

function clampVolume(v: number): number {
  if (Number.isNaN(v)) return 0.75;
  return Math.min(1, Math.max(0, v));
}

function getTrackById(id?: string | null): StreakSoundTrack {
  const allTracks = [
    ...STREAK_SOUNDS,
    SHABAS_SOUND,
    SIGNIN_SOUND,
    WRONG_PASSWORD_SOUND,
    TASK_COMPLETE_SOUND,
  ];
  const existingTrack = allTracks.find((t) => t.id === id);
  return existingTrack ?? STREAK_SOUNDS[0];
}

function seededShuffleIndices(len: number, seed: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  let s = (seed * 1664525 + 1013904223) >>> 0;
  for (let i = len - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Deterministic daily non-repeating shuffle across all available tracks:
 * every local calendar date maps to a shuffled permutation slot so broken/at_risk
 * days rotate through different sounds automatically without repeating yesterday's track.
 */
export function getDailyShuffledTrack(
  now: Date = new Date(),
  availablePool: StreakSoundTrack[] = STREAK_SOUNDS
): StreakSoundTrack {
  const pool = availablePool.length > 0 ? availablePool : STREAK_SOUNDS;
  const n = pool.length;
  if (n === 1) return pool[0];

  const dayEpoch = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  );
  const cycle = Math.floor(dayEpoch / n);
  const slot = ((dayEpoch % n) + n) % n;

  const perm = seededShuffleIndices(n, cycle + 37);
  if (cycle > 0 && n > 1) {
    const prevPerm = seededShuffleIndices(n, cycle - 1 + 37);
    if (perm[0] === prevPerm[n - 1]) {
      [perm[0], perm[1]] = [perm[1], perm[0]];
    }
  }

  return pool[perm[slot]];
}

export function resolveTrackForAlert(
  mode: StreakSoundMode = 'shuffle_daily',
  selectedId?: string,
  now: Date = new Date()
): StreakSoundTrack {
  const availablePool = STREAK_SOUNDS.filter((t) => !missingTracks.has(t.id));
  const pool = availablePool.length > 0 ? availablePool : STREAK_SOUNDS;

  if (mode === 'fixed') {
    const chosen = pool.find((t) => t.id === selectedId);
    return chosen ?? pool[0];
  }

  if (mode === 'random') {
    const nonRepeating = pool.filter((t) => t.id !== lastPlayedId);
    const pickFrom = nonRepeating.length > 0 ? nonRepeating : pool;
    return pickFrom[Math.floor(Math.random() * pickFrom.length)];
  }

  return getDailyShuffledTrack(now, pool);
}

function getOrCreateTrackAudio(track: StreakSoundTrack): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  const existing = audioElements.get(track.id);
  if (existing) return existing;

  const el = new Audio(track.url);
  el.preload = 'auto';
  el.loop = false;

  el.addEventListener('canplaythrough', () => {
    missingTracks.delete(track.id);
    if (state.status !== 'missing' || missingTracks.size < STREAK_SOUNDS.length) {
      state = { ...state, status: 'ready', errorMessage: null };
      notify();
    }
  });

  el.addEventListener('ended', () => {
    if (activeAudio === el) {
      state = { ...state, playing: false };
      notify();
    }
  });

  el.addEventListener('pause', () => {
    if (activeAudio === el && state.playing) {
      state = { ...state, playing: false };
      notify();
    }
  });

  el.addEventListener('error', () => {
    missingTracks.add(track.id);
    const allMissing = missingTracks.size >= STREAK_SOUNDS.length;
    state = {
      ...state,
      status: allMissing ? 'missing' : state.status,
      playing: activeAudio === el ? false : state.playing,
      errorMessage: allMissing
        ? 'No streak audio files could be loaded from /sounds/. Alerts will appear without audio.'
        : `Could not load ${track.url}; another sound will be used if available.`,
    };
    notify();
  });

  audioElements.set(track.id, el);
  return el;
}

export function subscribeAudioState(listener: AudioListener): () => void {
  listeners.add(listener);
  listener({ ...state, missingTrackIds: Array.from(missingTracks) });
  return () => {
    listeners.delete(listener);
  };
}

export function getAudioSnapshot(): AudioStateSnapshot {
  return { ...state, missingTrackIds: Array.from(missingTracks) };
}

async function checkSingleTrackAsset(track: StreakSoundTrack): Promise<boolean> {
  if (verifiedTracks.has(track.id)) return !missingTracks.has(track.id);
  const existingCheck = inFlightChecks.get(track.id);
  if (existingCheck) return existingCheck;

  const checkPromise = (async () => {
    const el = getOrCreateTrackAudio(track);
    try {
      const res = await fetch(track.url, { method: 'HEAD' });
      const ct = res.headers.get('content-type') ?? '';
      const isHtmlFallback = ct.includes('text/html');
      verifiedTracks.add(track.id);
      if (!res.ok || isHtmlFallback) {
        missingTracks.add(track.id);
        return false;
      }
      missingTracks.delete(track.id);
      // Only trigger load() if the element has never started loading and is idle,
      // so an in-progress play() call is never aborted with AbortError.
      if (el && el.paused && el.networkState === HTMLMediaElement.NETWORK_EMPTY) {
        el.load();
      }
      return true;
    } catch {
      return true;
    } finally {
      inFlightChecks.delete(track.id);
    }
  })();

  inFlightChecks.set(track.id, checkPromise);
  return checkPromise;
}

/**
 * Preloads all configured streak sounds and verifies that at least one audio asset resolves.
 */
export async function preloadStreakAudio(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    const [warningResults] = await Promise.all([
      Promise.all(STREAK_SOUNDS.map((t) => checkSingleTrackAsset(t))),
      checkSingleTrackAsset(SHABAS_SOUND),
    ]);
    const anyAvailable = warningResults.some(Boolean);
    if (!anyAvailable) {
      state = {
        ...state,
        status: 'missing',
        playing: false,
        errorMessage:
          'Audio files in /sounds/ are missing. Add .mp3 files to public/sounds/ or use silent alerts.',
      };
      notify();
      return false;
    }

    state = { ...state, status: 'ready', errorMessage: null };
    notify();
    return true;
  })();

  return preloadPromise;
}

/**
 * Unlocks audio playback inside a genuine user gesture (click/tap).
 */
export async function unlockStreakAudio(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtxCtor) {
      if (!audioCtx) audioCtx = new AudioCtxCtor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
    }
  } catch {
    // Ignore AudioContext errors and attempt HTMLAudioElement unlock
  }

  const available = await preloadStreakAudio();
  if (!available || state.status === 'missing') {
    return false;
  }

  if (state.unlocked) return true;

  const candidate =
    STREAK_SOUNDS.find((t) => !missingTracks.has(t.id)) ?? STREAK_SOUNDS[0];
  const el = getOrCreateTrackAudio(candidate);
  if (!el) return false;

  try {
    const prevMuted = el.muted;
    const prevVol = el.volume;
    el.muted = true;
    el.volume = 0;
    await el.play();
    el.pause();
    el.currentTime = 0;
    el.muted = prevMuted;
    el.volume = prevVol;
    state = { ...state, unlocked: true, status: 'ready', errorMessage: null };
    notify();
    return true;
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotSupportedError') {
      missingTracks.add(candidate.id);
    } else {
      state = { ...state, status: 'blocked' };
    }
    notify();
    return false;
  }
}

export function stopAlertSound(): void {
  if (activeBufferSource) {
    try {
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // Ignore stop errors
    }
    activeBufferSource = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }
  state = { ...state, playing: false };
  notify();
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtxCtor) return null;
  if (!audioCtx) audioCtx = new AudioCtxCtor();
  return audioCtx;
}

async function decodeAuthBufferIfReady(trackId: string): Promise<AudioBuffer | null> {
  const existing = authDecodedBuffers.get(trackId);
  if (existing) return existing;
  const raw = authAudioBuffers.get(trackId);
  const ctx = getOrCreateAudioContext();
  if (!raw || !ctx) return null;
  try {
    const copy = raw.slice(0);
    const decoded = await ctx.decodeAudioData(copy);
    authDecodedBuffers.set(trackId, decoded);
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Fetches & caches an auth audio MP3 once at module level (never aborted on unmount)
 * and keeps the reusable HTMLAudioElement instance untouched so navigation never aborts playback.
 */
function preloadAuthTrackBuffer(track: StreakSoundTrack): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  getOrCreateTrackAudio(track);
  if (authAudioBuffers.has(track.id)) return Promise.resolve(true);

  return (async () => {
    try {
      const res = await fetch(track.url);
      const ct = res.headers.get('content-type') ?? '';
      verifiedTracks.add(track.id);
      if (!res.ok || ct.includes('text/html')) {
        missingTracks.add(track.id);
        return false;
      }
      const rawBuf = await res.arrayBuffer();
      authAudioBuffers.set(track.id, rawBuf);
      void decodeAuthBufferIfReady(track.id);
      missingTracks.delete(track.id);
      return true;
    } catch {
      return false;
    }
  })();
}

export function preloadSignInSound(): void {
  if (typeof window === 'undefined') return;
  if (!signInBufferPromise || missingTracks.has(SIGNIN_SOUND.id)) {
    missingTracks.delete(SIGNIN_SOUND.id);
    signInBufferPromise = preloadAuthTrackBuffer(SIGNIN_SOUND);
  }
  if (!wrongPasswordBufferPromise || missingTracks.has(WRONG_PASSWORD_SOUND.id)) {
    missingTracks.delete(WRONG_PASSWORD_SOUND.id);
    wrongPasswordBufferPromise = preloadAuthTrackBuffer(WRONG_PASSWORD_SOUND);
  }
}

export function preloadTaskCompleteSound(): void {
  if (typeof window === 'undefined') return;
  if (!taskCompleteBufferPromise || missingTracks.has(TASK_COMPLETE_SOUND.id)) {
    missingTracks.delete(TASK_COMPLETE_SOUND.id);
    taskCompleteBufferPromise = preloadAuthTrackBuffer(TASK_COMPLETE_SOUND);
  }
}

/**
 * Warms up & unlocks Sign-In and Wrong-Password audio elements and AudioContext synchronously
 * inside the submit gesture so asynchronous post-auth playback always succeeds on browsers/phones.
 */
export function unlockAuthSounds(): void {
  if (typeof window === 'undefined') return;
  preloadSignInSound();

  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    void decodeAuthBufferIfReady(SIGNIN_SOUND.id);
    void decodeAuthBufferIfReady(WRONG_PASSWORD_SOUND.id);
  } catch {
    // Ignore AudioContext unlock issues
  }

  if (typeof Audio === 'undefined') return;
  for (const track of [SIGNIN_SOUND, WRONG_PASSWORD_SOUND]) {
    const el = getOrCreateTrackAudio(track);
    if (!el || !el.paused) continue;
    try {
      el.dataset.authIntent = 'unlock';
      el.muted = true;
      el.volume = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        void playPromise
          .then(() => {
            if (el.dataset.authIntent === 'unlock') {
              el.pause();
              el.currentTime = 0;
              el.muted = false;
            }
          })
          .catch(() => {
            el.muted = false;
          });
      }
    } catch {
      // Ignore unlock failures
    }
  }
}

export async function playTrack(
  track: StreakSoundTrack,
  volume = 0.75,
  allowFallback = true,
  markUnlocked = true
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  if (missingTracks.has(track.id) && allowFallback) {
    const alt = STREAK_SOUNDS.find((t) => !missingTracks.has(t.id));
    if (!alt) {
      return { played: false, track, reason: 'missing' };
    }
    track = alt;
  }

  const el = getOrCreateTrackAudio(track);
  if (!el) return { played: false, track, reason: 'error' };

  if (activeAudio && activeAudio !== el) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }
  activeAudio = el;

  // Start play synchronously in the user gesture call frame
  try {
    el.pause();
    el.currentTime = 0;
    el.loop = false;
    el.muted = false;
    el.volume = clampVolume(volume);
    const playPromise = el.play();
    void preloadStreakAudio();
    await playPromise;
    lastPlayedId = track.id;
    state = {
      ...state,
      unlocked: markUnlocked ? true : state.unlocked,
      playing: true,
      status: 'ready',
      currentTrackId: track.id,
      currentTrackLabel: track.label,
      errorMessage: null,
    };
    notify();
    return { played: true, track };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    await checkSingleTrackAsset(track);

    if (missingTracks.has(track.id) || name === 'NotSupportedError') {
      missingTracks.add(track.id);
      if (allowFallback) {
        const alt = STREAK_SOUNDS.find((t) => !missingTracks.has(t.id));
        if (alt) {
          return playTrack(alt, volume, false);
        }
      }
      state = {
        ...state,
        status: missingTracks.size >= STREAK_SOUNDS.length ? 'missing' : state.status,
        playing: false,
        errorMessage: `Sound ${track.url} could not be loaded.`,
      };
      notify();
      return { played: false, track, reason: 'missing' };
    }

    if (name === 'NotAllowedError' || name === 'AbortError') {
      state = {
        ...state,
        status: name === 'NotAllowedError' ? 'blocked' : state.status,
        playing: false,
      };
      notify();
      return { played: false, track, reason: 'blocked' };
    }

    state = { ...state, playing: false };
    notify();
    return { played: false, track, reason: 'error' };
  }
}

export async function playAlertSound(
  volume = 0.75,
  options?: {
    mode?: StreakSoundMode;
    selectedId?: string;
    trackId?: string;
    now?: Date;
  }
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  const track = options?.trackId
    ? getTrackById(options.trackId)
    : resolveTrackForAlert(options?.mode ?? 'shuffle_daily', options?.selectedId, options?.now);
  return playTrack(track, volume, true);
}

/**
 * Plays shabas-beta.mp3 once (with a short debounce so simultaneous triggers don't overlap).
 */
export async function playPraiseSound(
  volume = 0.75
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  const nowMs = Date.now();
  if (nowMs - lastPraiseAt < 2000 && state.playing && state.currentTrackId === SHABAS_SOUND.id) {
    return { played: true, track: SHABAS_SOUND };
  }
  lastPraiseAt = nowMs;
  return playTrack(SHABAS_SOUND, volume, false);
}

async function playAuthTrack(
  track: StreakSoundTrack,
  preloadTask: Promise<boolean> | null,
  volume: number,
  getLastPlayed: () => number,
  setLastPlayed: (ts: number) => void,
  minCooldownMs = 350
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  if (typeof window === 'undefined') {
    return { played: false, track, reason: 'error' };
  }

  const nowMs = Date.now();
  if (
    nowMs - getLastPlayed() < minCooldownMs &&
    ((activeAudio && !activeAudio.paused && activeAudio === audioElements.get(track.id)) ||
      activeBufferSource)
  ) {
    return { played: true, track };
  }
  setLastPlayed(nowMs);

  // Resume AudioContext synchronously during gesture before awaiting any preload
  const ctx = getOrCreateAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  // Stop any prior audio before playing feedback
  if (activeBufferSource) {
    try {
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // Ignore stop errors
    }
    activeBufferSource = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
  }

  // Wait for module-level preload if still in flight (never tied to React component lifecycle)
  if (!authAudioBuffers.has(track.id) && preloadTask) {
    await preloadTask;
  }

  // Prefer unlocked Web Audio AudioContext buffer (immune to async HTMLAudioElement autoplay limits)
  if (ctx && ctx.state === 'running') {
    const decoded = await decodeAuthBufferIfReady(track.id);
    if (decoded) {
      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = clampVolume(volume);
        source.buffer = decoded;
        source.connect(gain);
        gain.connect(ctx.destination);
        activeBufferSource = source;
        source.onended = () => {
          if (activeBufferSource === source) {
            activeBufferSource = null;
            state = { ...state, playing: false };
            notify();
          }
        };
        source.start(0);
        state = {
          ...state,
          playing: true,
          currentTrackId: track.id,
          currentTrackLabel: track.label,
          errorMessage: null,
        };
        notify();
        return { played: true, track };
      } catch {
        // Fall through to HTMLAudioElement playback
      }
    }
  }

  if (typeof Audio === 'undefined') {
    return { played: false, track, reason: 'error' };
  }
  if (missingTracks.has(track.id)) {
    return { played: false, track, reason: 'missing' };
  }

  const el = getOrCreateTrackAudio(track);
  if (!el) {
    return { played: false, track, reason: 'error' };
  }
  activeAudio = el;

  try {
    el.dataset.authIntent = 'play';
    el.pause();
    el.currentTime = 0;
    el.loop = false;
    el.muted = false;
    el.volume = clampVolume(volume);
    await el.play();
    state = {
      ...state,
      playing: true,
      currentTrackId: track.id,
      currentTrackLabel: track.label,
      errorMessage: null,
    };
    notify();
    return { played: true, track };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'AbortError') {
      state = {
        ...state,
        status: name === 'NotAllowedError' ? 'blocked' : state.status,
        playing: false,
      };
      notify();
      return { played: false, track, reason: 'blocked' };
    }
    if (name === 'NotSupportedError') {
      missingTracks.add(track.id);
      state = { ...state, playing: false };
      notify();
      return { played: false, track, reason: 'missing' };
    }
    state = { ...state, playing: false };
    notify();
    return { played: false, track, reason: 'error' };
  }
}

/**
 * Plays carryminati.mp3 on sign-in from the module-level preloaded cache / AudioBuffer.
 */
export async function playSignInSound(
  volume = 0.85
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  preloadSignInSound();
  return playAuthTrack(
    SIGNIN_SOUND,
    signInBufferPromise,
    volume,
    () => lastSignInPlayedAt,
    (ts) => {
      lastSignInPlayedAt = ts;
    }
  );
}

/**
 * Plays nikal-lavde.mp3 when sign-in fails (wrong password, unknown user, or too many requests).
 */
export async function playWrongPasswordSound(
  volume = 0.85
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  preloadSignInSound();
  return playAuthTrack(
    WRONG_PASSWORD_SOUND,
    wrongPasswordBufferPromise,
    volume,
    () => lastWrongPasswordPlayedAt,
    (ts) => {
      lastWrongPasswordPlayedAt = ts;
    }
  );
}

/**
 * Plays shabas-beta.mp3 whenever a to-do task is ticked complete.
 */
export async function playTaskCompleteSound(
  volume = 0.8
): Promise<{ played: boolean; track: StreakSoundTrack; reason?: 'missing' | 'blocked' | 'error' }> {
  preloadTaskCompleteSound();
  return playAuthTrack(
    TASK_COMPLETE_SOUND,
    taskCompleteBufferPromise,
    volume,
    () => lastTaskCompletePlayedAt,
    (ts) => {
      lastTaskCompletePlayedAt = ts;
    },
    80
  );
}

/**
 * Lightweight procedural Web Audio bounce chime for interactive 3D emblem taps (zero network fetch).
 */
export function playUiBounceChime(volume = 0.16): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09); // G5
    gain.gain.setValueAtTime(Math.max(0.01, Math.min(0.35, volume)), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  } catch {
    // Ignore blocked Web Audio contexts silently
  }
}
