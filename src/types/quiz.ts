// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-U2BN3C6GP3
import type { QuizDifficultyMode, QuizLanguage, QuizQuestion } from '@/data/quizBank/types';
import type { AllowedDsaTopic } from '@/utils/aiQuizShared';
export type { QuizDifficultyMode, QuizLanguage } from '@/data/quizBank/types';

export type QuizMasteryLevel = 'novice' | 'developing' | 'mastered';

export interface QuizAttemptDoc {
  id: string;
  language: QuizLanguage;
  topicId: string;
  topicName: string;
  difficulty: QuizDifficultyMode;
  startedAt: string;
  finishedAt: string;
  score: number;
  total: number;
  questionIds: string[];
  /**
   * Chosen index mapped back to each canonical question's `options` array (`-1` = skipped).
   */
  answers: number[];
  xpEarned: number;
  durationSec: number;
  weekId?: string | null;
  source: 'bank' | 'ai';
  countedForStreak?: boolean;
}

export interface QuizTopicStatsDoc {
  topicId: string;
  language: QuizLanguage;
  topicName: string;
  bestScore: number;
  lastScore: number;
  attempts: number;
  masteryLevel: QuizMasteryLevel;
  recentQuestionIds: string[];
  wrongQuestionIds: string[];
  revisitNextAt?: string | null;
  revisitIntervalDays?: number | null;
  lastAttemptAt: string;
}

export interface SmartQuizSuggestion {
  language: QuizLanguage;
  topicId: string;
  topicName: string;
  reasonTaskTitle?: string;
}

export interface QuizCacheDoc {
  cacheKey: string;
  language: QuizLanguage;
  topic: string;
  normalizedTopic: string;
  difficulty: QuizDifficultyMode;
  questions: QuizQuestion[];
  dsaTopics: AllowedDsaTopic[];
  modelUsed?: string;
  createdAt: string;
  expiresAt: string;
}

export interface QuizReportDoc {
  id: string;
  questionHash: string;
  language: QuizLanguage;
  topicName: string;
  questionText: string;
  reason: string;
  details?: string;
  createdAt: string;
}

export interface QuizUsageDoc {
  dateKey: string;
  minuteBucket: number;
  dailyCount: number;
  minuteCount: number;
  dailyLimit: number;
  minuteLimit: number;
  updatedAt: string;
}
