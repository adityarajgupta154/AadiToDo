// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-XY4GXC3MXA
import type { AccentTheme, MascotOutfit } from '@/types';

export interface AccentThemeMeta {
  id: AccentTheme;
  label: string;
  tagline: string;
  primary: string;
  deep: string;
  accent: string;
  lip: string;
  primaryRgb: string;
  deepRgb: string;
  accentRgb: string;
}

export const ACCENT_THEMES: AccentThemeMeta[] = [
  {
    id: 'hero-red',
    label: 'Hero Red',
    tagline: 'Original Avengers crimson & gold',
    primary: '#D7263D',
    deep: '#B3122A',
    accent: '#F5B301',
    lip: '#8E0D22',
    primaryRgb: '215 38 61',
    deepRgb: '179 18 42',
    accentRgb: '245 179 1',
  },
  {
    id: 'ocean-blue',
    label: 'Ocean Blue',
    tagline: 'Arc-reactor cobalt & sky glow',
    primary: '#0284C7',
    deep: '#0369A1',
    accent: '#38BDF8',
    lip: '#075985',
    primaryRgb: '2 132 199',
    deepRgb: '3 105 161',
    accentRgb: '56 189 248',
  },
  {
    id: 'forest-green',
    label: 'Forest Green',
    tagline: 'Emerald circuit & mint sparks',
    primary: '#16A34A',
    deep: '#15803D',
    accent: '#4ADE80',
    lip: '#14532D',
    primaryRgb: '22 163 74',
    deepRgb: '21 128 61',
    accentRgb: '74 222 128',
  },
  {
    id: 'purple-galaxy',
    label: 'Purple Galaxy',
    tagline: 'Cosmic violet & nebula gold',
    primary: '#7C3AED',
    deep: '#5B21B6',
    accent: '#C084FC',
    lip: '#4C1D95',
    primaryRgb: '124 58 237',
    deepRgb: '91 33 182',
    accentRgb: '192 132 252',
  },
];

export interface MascotOutfitMeta {
  id: MascotOutfit;
  label: string;
  unlockLevel: number;
  description: string;
  previewPrimary: string;
  previewSecondary: string;
}

export const MASCOT_OUTFITS: MascotOutfitMeta[] = [
  {
    id: 'classic',
    label: 'Classic Hero',
    unlockLevel: 1,
    description: 'Signature white armor & fluttering crimson cape',
    previewPrimary: '#D7263D',
    previewSecondary: '#F5B301',
  },
  {
    id: 'cyber-visor',
    label: 'Cyber Visor',
    unlockLevel: 3,
    description: 'Holographic cyan scanner visor & cobalt cape',
    previewPrimary: '#0284C7',
    previewSecondary: '#38BDF8',
  },
  {
    id: 'golden-cape',
    label: 'Golden Cape',
    unlockLevel: 5,
    description: 'Champion gold trim, gleaming boots & solar cape',
    previewPrimary: '#F59E0B',
    previewSecondary: '#FDE047',
  },
  {
    id: 'galaxy-suit',
    label: 'Galaxy Suit',
    unlockLevel: 7,
    description: 'Mythic cosmic suit with starlight core & nebula cape',
    previewPrimary: '#7C3AED',
    previewSecondary: '#C084FC',
  },
];

export function getUnlockedOutfitsForLevel(level: number): MascotOutfit[] {
  return MASCOT_OUTFITS.filter((o) => level >= o.unlockLevel).map((o) => o.id);
}

export function applyAccentTheme(themeId: AccentTheme = 'hero-red'): void {
  if (typeof document === 'undefined') return;
  const meta = ACCENT_THEMES.find((t) => t.id === themeId) ?? ACCENT_THEMES[0];
  const root = document.documentElement;
  root.setAttribute('data-accent-theme', meta.id);
  root.style.setProperty('--brand-red-rgb', meta.primaryRgb);
  root.style.setProperty('--brand-red-deep-rgb', meta.deepRgb);
  root.style.setProperty('--brand-gold-rgb', meta.accentRgb);
  root.style.setProperty('--press-lip-red', meta.lip);
  root.style.setProperty('--accent-primary', meta.primary);
  root.style.setProperty('--accent-deep', meta.deep);
}
