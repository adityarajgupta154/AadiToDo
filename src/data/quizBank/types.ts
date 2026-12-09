export type QuizLanguage = 'java' | 'javascript';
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
  codeLanguage?: 'java' | 'javascript';
  expectedOutput?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  tags?: string[];
  aiGenerated?: boolean;
  questionHash?: string;
  verifiedExecution?: boolean;
}
