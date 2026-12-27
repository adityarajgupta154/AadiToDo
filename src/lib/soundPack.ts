// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-A4EPPSOAS7
import { useRoadmapStore } from '@/store/useRoadmapStore';

export type SfxKind = 'tick' | 'levelUp' | 'pour' | 'pop' | 'error' | 'pageFlip';
export type AmbientSoundKind = 'none' | 'rain' | 'lofi' | 'white-noise';

interface AmbientController {
  kind: Exclude<AmbientSoundKind, 'none'>;
  stop: () => void;
  setVolume: (vol: number) => void;
}

let sfxCtx: AudioContext | null = null;
let sfxUnlocked = false;
let unlockListenerBound = false;
let activeAmbient: AmbientController | null = null;

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!sfxCtx || sfxCtx.state === 'closed') {
    sfxCtx = new Ctor();
  }
  return sfxCtx;
}

function ensureUserUnlockBinding(): void {
  if (typeof window === 'undefined' || unlockListenerBound) return;
  unlockListenerBound = true;
  const onFirstGesture = () => {
    sfxUnlocked = true;
    const ctx = sfxCtx;
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
  window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && !activeAmbient && sfxCtx?.state === 'running') {
      void sfxCtx.suspend().catch(() => {});
    }
  });
}

export function unlockSoundPack(): boolean {
  sfxUnlocked = true;
  const ctx = getOrCreateContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return true;
}

function getSfxConfig(): { enabled: boolean; volume: number } {
  const prefs = useRoadmapStore.getState().preferences;
  const rawVol = typeof prefs?.soundPackVolume === 'number' && Number.isFinite(prefs.soundPackVolume)
    ? prefs.soundPackVolume
    : 0.5;
  return {
    enabled: prefs?.soundPackEnabled !== false,
    volume: Math.max(0, Math.min(1, rawVol)),
  };
}

/**
 * Play a procedural UI sound effect (respects user interaction gating and preferences).
 */
export function playSfx(kind: SfxKind, forcePlay = false): void {
  ensureUserUnlockBinding();
  if (typeof window === 'undefined') return;
  if (!sfxUnlocked && !forcePlay) return;

  const { enabled, volume } = getSfxConfig();
  if ((!enabled && !forcePlay) || volume <= 0.01) return;

  const ctx = getOrCreateContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    if (!forcePlay) return;
    void ctx.resume().catch(() => {});
  }

  try {
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const gainValue = Number.isFinite(volume) ? volume * 0.4 : 0.2;
    const master = ctx.createGain();
    master.gain.setValueAtTime(gainValue, now);
    master.connect(ctx.destination);
    if (kind === 'tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.45, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (kind === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.065);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.42, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.085);
    } else if (kind === 'pour') {
      // Soft waterfill bubble sweep + splash harmonic
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
      osc2.frequency.setValueAtTime(540, now + 0.06);
      osc2.frequency.exponentialRampToValueAtTime(1040, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 0.27);
      osc2.start(now + 0.05);
      osc2.stop(now + 0.27);
    } else if (kind === 'levelUp') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.5 : 0.36, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === notes.length - 1 ? 0.42 : 0.22));
        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + 0.45);
      });
    } else if (kind === 'pageFlip') {
      // Subtle crisp notebook paper turn (< 110ms bandpass noise burst)
      const len = Math.floor(ctx.sampleRate * 0.1);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 0.09);
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(now);
      src.stop(now + 0.1);
    } else if (kind === 'error') {
      const freqs = [280, 195];
      freqs.forEach((freq, idx) => {
        const start = now + idx * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.32, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + 0.15);
      });
    }
  } catch {
    // Ignore transient Web Audio errors on locked contexts
  }
}

function createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink/brownish tilt so study ambient noise sounds warm rather than hissy
    lastOut = (lastOut + 0.06 * white) / 1.06;
    data[i] = lastOut * 2.4;
  }
  return buffer;
}

export function stopAmbientLoop(): void {
  if (activeAmbient) {
    try {
      activeAmbient.stop();
    } catch {
      // Ignore cleanup errors
    }
    activeAmbient = null;
  }
}

export function setAmbientVolume(volume: number): void {
  if (activeAmbient) {
    activeAmbient.setVolume(Math.max(0, Math.min(1, volume)));
  }
}

/**
 * Start a procedural Web Audio ambient focus soundscape (`rain`, `lofi`, or `white-noise`).
 */
export function startAmbientLoop(kind: AmbientSoundKind, volumeOverride?: number): void {
  stopAmbientLoop();
  if (kind === 'none' || typeof window === 'undefined') return;

  unlockSoundPack();
  const ctx = getOrCreateContext();
  if (!ctx) return;

  try {
    const rawVol =
      typeof volumeOverride === 'number' && Number.isFinite(volumeOverride)
        ? volumeOverride
        : getSfxConfig().volume;
    const volume = Math.max(0, Math.min(1, rawVol));
    const nowInit = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.02, volume * 0.35), nowInit);
    master.connect(ctx.destination);

  const cleanups: Array<() => void> = [];

  if (kind === 'white-noise' || kind === 'rain') {
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(ctx, 3);
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = kind === 'rain' ? 950 : 620;
    filter.Q.value = kind === 'rain' ? 0.55 : 0.7;

    noiseSource.connect(filter);
    filter.connect(master);
    noiseSource.start();
    cleanups.push(() => {
      try {
        noiseSource.stop();
      } catch {
        // Ignore
      }
      noiseSource.disconnect();
    });

    if (kind === 'rain') {
      // Subtle random raindrop plinks
      const dropInterval = window.setInterval(() => {
        if (ctx.state !== 'running') return;
        const now = ctx.currentTime;
        const dropOsc = ctx.createOscillator();
        const dropGain = ctx.createGain();
        dropOsc.type = 'sine';
        dropOsc.frequency.setValueAtTime(1100 + Math.random() * 900, now);
        dropOsc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
        dropGain.gain.setValueAtTime(0.001, now);
        dropGain.gain.linearRampToValueAtTime(0.06, now + 0.008);
        dropGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        dropOsc.connect(dropGain);
        dropGain.connect(master);
        dropOsc.start(now);
        dropOsc.stop(now + 0.075);
      }, 650);
      cleanups.push(() => window.clearInterval(dropInterval));
    }
  } else if (kind === 'lofi') {
    // Mellow lowpass vinyl bed + soft warm Rhodes chord cycle
    const crackle = ctx.createBufferSource();
    crackle.buffer = createNoiseBuffer(ctx, 3);
    crackle.loop = true;
    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'lowpass';
    crackleFilter.frequency.value = 380;
    const crackleGain = ctx.createGain();
    crackleGain.gain.value = 0.28;
    crackle.connect(crackleFilter);
    crackleFilter.connect(crackleGain);
    crackleGain.connect(master);
    crackle.start();
    cleanups.push(() => {
      try {
        crackle.stop();
      } catch {
        // Ignore
      }
      crackle.disconnect();
    });

    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ];
    let step = 0;

    const triggerChord = () => {
      if (ctx.state !== 'running') return;
      const chord = chords[step % chords.length];
      step += 1;
      const now = ctx.currentTime;
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        lp.type = 'lowpass';
        lp.frequency.value = 720;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        osc.connect(lp);
        lp.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + 2.35);
      });
    };

    triggerChord();
    const chordTimer = window.setInterval(triggerChord, 2500);
    cleanups.push(() => window.clearInterval(chordTimer));
  }

  activeAmbient = {
    kind,
    stop: () => {
      cleanups.forEach((fn) => fn());
      master.disconnect();
    },
    setVolume: (nextVol: number) => {
      if (Number.isFinite(nextVol) && Number.isFinite(ctx.currentTime)) {
        try {
          master.gain.setTargetAtTime(Math.max(0.02, nextVol * 0.35), ctx.currentTime, 0.08);
        } catch {
          // Ignore invalid target errors
        }
      }
    },
  };
  } catch {
    activeAmbient = null;
  }
}
