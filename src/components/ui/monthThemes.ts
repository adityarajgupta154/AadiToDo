// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MAHO4MLJ7B
import { Bot, Brain, Code2, Laptop, LineChart, Sparkles } from 'lucide-react';

export type MonthNumber = 1 | 2 | 3 | 4 | 5 | 6;

export const MONTH_ICONS: Record<MonthNumber, typeof Laptop> = {
  1: Laptop,
  2: Code2,
  3: Brain,
  4: LineChart,
  5: Sparkles,
  6: Bot,
};

export interface MonthTheme {
  month: MonthNumber;
  name: string;
  gradientClass: string;
  tintClass: string;
  borderClass: string;
  accentHex: string;
  headerTextClass: string;
  pillBgClass: string;
  targetBgClass: string;
  ringColor: string;
}

export const MONTH_THEMES: Record<MonthNumber, MonthTheme> = {
  1: {
    month: 1,
    name: 'Red',
    gradientClass: 'bg-month-1',
    tintClass: 'bg-month-1-tint',
    borderClass: 'border-[#F5B7C0]',
    accentHex: '#D7263D',
    headerTextClass: 'text-white',
    pillBgClass: 'bg-[#B3122A]/25 text-white border border-white/30',
    targetBgClass: 'bg-[#FADADF] border-[#F2A7B3]',
    ringColor: '#D7263D',
  },
  2: {
    month: 2,
    name: 'Gold',
    gradientClass: 'bg-month-2',
    tintClass: 'bg-month-2-tint',
    borderClass: 'border-[#F8DC88]',
    accentHex: '#F59E0B',
    headerTextClass: 'text-ink',
    pillBgClass: 'bg-white/60 text-ink border border-[#E5A00D]/30',
    targetBgClass: 'bg-[#FDECB8] border-[#F4CD62]',
    ringColor: '#F59E0B',
  },
  3: {
    month: 3,
    name: 'Blue',
    gradientClass: 'bg-month-3',
    tintClass: 'bg-month-3-tint',
    borderClass: 'border-[#B3D1FF]',
    accentHex: '#3B82F6',
    headerTextClass: 'text-[#13294B]',
    pillBgClass: 'bg-white/60 text-[#13294B] border border-[#3B82F6]/25',
    targetBgClass: 'bg-[#D6E6FF] border-[#9EC3FE]',
    ringColor: '#3B82F6',
  },
  4: {
    month: 4,
    name: 'Purple',
    gradientClass: 'bg-month-4',
    tintClass: 'bg-month-4-tint',
    borderClass: 'border-[#D2C2FE]',
    accentHex: '#7C3AED',
    headerTextClass: 'text-white',
    pillBgClass: 'bg-[#5B21B6]/25 text-white border border-white/30',
    targetBgClass: 'bg-[#E4D9FE] border-[#C1ACFD]',
    ringColor: '#7C3AED',
  },
  5: {
    month: 5,
    name: 'Green',
    gradientClass: 'bg-month-5',
    tintClass: 'bg-month-5-tint',
    borderClass: 'border-[#B7E4BC]',
    accentHex: '#34A853',
    headerTextClass: 'text-[#153620]',
    pillBgClass: 'bg-white/60 text-[#153620] border border-[#34A853]/25',
    targetBgClass: 'bg-[#D4F0D7] border-[#9FDAA5]',
    ringColor: '#34A853',
  },
  6: {
    month: 6,
    name: 'Cyan',
    gradientClass: 'bg-month-6',
    tintClass: 'bg-month-6-tint',
    borderClass: 'border-[#AEEAF5]',
    accentHex: '#22B8CF',
    headerTextClass: 'text-[#113542]',
    pillBgClass: 'bg-white/60 text-[#113542] border border-[#22B8CF]/30',
    targetBgClass: 'bg-[#CCEFF7] border-[#8ADBE9]',
    ringColor: '#22B8CF',
  },
};
