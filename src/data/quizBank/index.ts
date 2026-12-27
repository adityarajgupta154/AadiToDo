// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-WSBEAG7K3R
import { QUIZ_TOPICS, QUIZ_TOPICS_BY_ID } from './catalog';
import { JAVA_ADVANCED_QUESTIONS } from './javaAdvanced';
import { JAVA_CORE_QUESTIONS } from './javaCore';
import type { QuizLanguage, QuizQuestion, QuizTopicMeta } from './types';

export * from './types';
export { QUIZ_TOPICS, QUIZ_TOPICS_BY_ID };

export const ALL_QUIZ_QUESTIONS: QuizQuestion[] = [
  ...JAVA_CORE_QUESTIONS,
  ...JAVA_ADVANCED_QUESTIONS,
];

export const QUIZ_QUESTIONS_BY_ID = new Map(ALL_QUIZ_QUESTIONS.map((q) => [q.id, q]));

export const QUIZ_QUESTIONS_BY_TOPIC = ALL_QUIZ_QUESTIONS.reduce<Record<string, QuizQuestion[]>>(
  (acc, item) => {
    if (!acc[item.topicId]) acc[item.topicId] = [];
    acc[item.topicId].push(item);
    return acc;
  },
  {}
);

export function getTopicsForLanguage(language: QuizLanguage): QuizTopicMeta[] {
  return QUIZ_TOPICS.filter((t) => t.language === language);
}
