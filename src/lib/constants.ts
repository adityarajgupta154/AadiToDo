// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-TNZ7OTWCWS
/**
 * Shared route paths, localStorage/sessionStorage keys, and Firestore collection
 * names (Task C2). Values match existing production strings verbatim.
 */

export const APP_ROUTES = {
  HOME: '/',
  APP: '/app',
  DASHBOARD: '/dashboard',
  LOGIN: '/login',
  ROADMAP: '/roadmap',
  ROADMAP_A2Z: '/roadmap/a2z',
  MONTH: (n: number | string) => `/month/${n}` as const,
  WEEK: (n: number | string) => `/week/${n}` as const,
  DSA: '/dsa',
  PRACTICE: '/practice',
  PROJECTS: '/projects',
  LOG: '/log',
  ANALYTICS: '/analytics',
  RESOURCES: '/resources',
  SETTINGS: '/settings',
} as const;

export const STORAGE_KEYS = {
  THEME: 'ai-roadmap-theme',
  ANIMATION_PREF: 'ai-roadmap-animation-pref',
  REDUCE_ANIMATIONS: 'ai-roadmap-reduce-animations',
  FPS_PROBE_CACHE: 'ai-roadmap-fps-probe',
  PAGE_FLIP_SOUND: 'ai-roadmap-page-flip-sound',
  PWA_DISMISSED_UNTIL: 'ai-roadmap-pwa-dismissed-until',
  PWA_NEVER_SHOW: 'ai-roadmap-pwa-never-show',
  QUIZ_DRAFT: 'ai-roadmap-topic-quiz-draft-v1',
  A2Z_CUSTOM_DRAFT: 'ai-roadmap-a2z-custom-draft-v1',
} as const;

export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  WEEKS: 'weeks',
  TASKS: 'tasks',
  LOGS: 'logs',
  LEETCODE_QUESTIONS: 'leetcodeQuestions',
  PROJECTS: 'projects',
  RESOURCES: 'resources',
  QUIZ_ATTEMPTS: 'quizAttempts',
  QUIZ_STATS: 'quizStats',
  QUIZ_CACHE: 'quizCache',
  QUIZ_REPORTS: 'quizReports',
  QUESTS: 'quests',
  REWARDS: 'rewards',
  A2Z_PROGRESS: 'a2zProgress',
  A2Z_CUSTOM: 'a2zCustom',
  META: 'meta',
} as const;
