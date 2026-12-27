// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-EHW6GQD4L6
import { computeQuestionHash, type QuizLanguageValue } from '../../src/utils/aiQuizShared.ts';

export interface GeneratedQuestionCandidate {
  question: string;
  kind: 'output' | 'concept' | 'bug';
  code?: string;
  codeLanguage?: 'java';
  expectedOutput?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: 'easy' | 'medium';
}

export interface VerifiedAiQuestion extends GeneratedQuestionCandidate {
  id: string;
  language: QuizLanguageValue;
  questionHash: string;
  aiGenerated: true;
  verifiedExecution?: boolean;
}

const SUSPICIOUS_PATTERNS: RegExp[] = [
  /\brequire\s*\(/i,
  /\bimport\s*\(/i,
  /\bimport\s+[\w*{]/i,
  /\bfetch\s*\(/i,
  /\bXMLHttpRequest\b/i,
  /\bWebSocket\b/i,
  /\beval\s*\(/i,
  /\bFunction\s*\(/,
  /\bprocess\b/,
  /\bglobalThis\b/,
  /\bchild_process\b/i,
  /\bfs\s*\./,
  /\bdocument\s*\.\s*cookie\b/i,
  /\blocalStorage\b/i,
  /\bsessionStorage\b/i,
  /\bwindow\s*\.\s*location\b/i,
  /\bwhile\s*\(\s*true\s*\)/,
  /\bfor\s*\(\s*;\s*;\s*\)/,
  /\bProcessBuilder\b/,
  /\bRuntime\s*\.\s*getRuntime\b/,
  /\bHttpURLConnection\b/,
  /\bjava\.net\.|\bjava\.io\.File/i,
];

export function containsSuspiciousCode(code?: string): boolean {
  if (!code) return false;
  return SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(code));
}

export function normalizeComparableOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .trim()
    .replace(/\n+/g, ' | ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function verifyCandidateQuestions(params: {
  candidates: GeneratedQuestionCandidate[];
  language: QuizLanguageValue;
  avoidHashes: Set<string>;
  bankHashes?: Set<string>;
}): { valid: VerifiedAiQuestion[]; droppedCount: number } {
  const { candidates, language, avoidHashes, bankHashes } = params;
  const valid: VerifiedAiQuestion[] = [];
  const seenInBatch = new Set<string>();
  let droppedCount = 0;

  for (const item of candidates) {
    const trimmedOptions = item.options.map((o) => o.trim()) as [string, string, string, string];
    if (new Set(trimmedOptions.map((o) => o.toLowerCase())).size !== 4) {
      droppedCount += 1;
      continue;
    }

    const codeText = item.code?.trim() || undefined;
    if (codeText) {
      const nonEmptyLines = codeText.split('\n').filter((l) => l.trim().length > 0);
      if (nonEmptyLines.length > 10 || containsSuspiciousCode(codeText)) {
        droppedCount += 1;
        continue;
      }
    }

    const qHash = computeQuestionHash({
      language,
      question: item.question,
      code: codeText,
    });

    if (avoidHashes.has(qHash) || bankHashes?.has(qHash) || seenInBatch.has(qHash)) {
      droppedCount += 1;
      continue;
    }

    const effectiveCodeLang = item.codeLanguage ?? (codeText ? language : undefined);

    seenInBatch.add(qHash);
    valid.push({
      question: item.question.trim(),
      kind: item.kind,
      ...(codeText ? { code: codeText, codeLanguage: effectiveCodeLang ?? language } : {}),
      ...(item.expectedOutput ? { expectedOutput: item.expectedOutput.trim() } : {}),
      options: trimmedOptions,
      correctIndex: item.correctIndex,
      explanation: item.explanation.trim(),
      difficulty: item.difficulty,
      id: `ai-${qHash.slice(0, 10)}`,
      language,
      questionHash: qHash,
      aiGenerated: true,
    });
  }

  return { valid, droppedCount };
}
