// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-A7PA2KPBFS
import { create } from 'zustand';

export interface FloatingXpItem {
  id: number;
  label: string;
}

export interface CelebrationPayload {
  title: string;
  subtitle: string;
}

interface GamificationFeedbackState {
  xpBursts: FloatingXpItem[];
  celebration: CelebrationPayload | null;
  pushXpBurst: (amount?: number, suffix?: string) => void;
  showCelebration: (title: string, subtitle: string) => void;
  clearCelebration: () => void;
}

export const useGamificationFeedbackStore = create<GamificationFeedbackState>((set) => ({
  xpBursts: [],
  celebration: null,
  pushXpBurst: (amount = 25, suffix = 'XP') => {
    const id = Date.now() + Math.random();
    set((s) => ({
      xpBursts: [...s.xpBursts.slice(-3), { id, label: `+${amount} ${suffix}` }],
    }));
    window.setTimeout(() => {
      set((s) => ({ xpBursts: s.xpBursts.filter((item) => item.id !== id) }));
    }, 1100);
  },
  showCelebration: (title, subtitle) => {
    set({ celebration: { title, subtitle } });
    window.setTimeout(() => {
      set((s) => (s.celebration?.title === title ? { celebration: null } : s));
    }, 3400);
  },
  clearCelebration: () => set({ celebration: null }),
}));
