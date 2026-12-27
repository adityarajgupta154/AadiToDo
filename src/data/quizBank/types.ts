// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-25WM7RKBV4
export type QuizLanguage = 'java';
export type QuizQuestionDifficulty = 'easy' | 'medium';
export type QuizDifficultyMode = 'easy' | 'medium' | 'mixed';

export interface QuizTopicMeta {
  id: string;
  language: QuizLanguage;
  name: string;
  category: string;
  aliases: string[];
  roadmapWeeks: number[];
  keywords: string[];
}

export interface QuizQuestion {
  id: string;
  language: QuizLanguage;
  topicId: string;
  difficulty: QuizQuestionDifficulty;
  kind?: 'output' | 'concept' | 'bug';
  question: string;
  code?: string;
  codeLanguage?: 'java';
  expectedOutput?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  tags?: string[];
  aiGenerated?: boolean;
  questionHash?: string;
  verifiedExecution?: boolean;
}
