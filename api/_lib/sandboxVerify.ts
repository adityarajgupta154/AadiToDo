import vm from 'node:vm';
import { computeQuestionHash, type QuizLanguageValue } from '../../src/utils/aiQuizShared.ts';

export interface GeneratedQuestionCandidate {
  question: string;
  kind: 'output' | 'concept' | 'bug';
  code?: string;
  codeLanguage?: 'java' | 'javascript';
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

export function formatVmArg(arg: unknown): string {
  if (typeof arg === 'string') return arg;
  if (arg === undefined) return 'undefined';
  if (arg === null) return 'null';
  if (typeof arg === 'number' || typeof arg === 'boolean' || typeof arg === 'bigint') {
    return String(arg);
  }
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

export function runJsSnippetInSandbox(
  code: string,
  timeoutMs = 250
): { ok: true; output: string } | { ok: false; error: string } {
  if (containsSuspiciousCode(code)) {
    return { ok: false, error: 'Suspicious API call blocked.' };
  }

  const lines: string[] = [];
  const safeConsole = Object.freeze({
    log: (...args: unknown[]) => lines.push(args.map(formatVmArg).join(' ')),
    info: (...args: unknown[]) => lines.push(args.map(formatVmArg).join(' ')),
    warn: (...args: unknown[]) => lines.push(args.map(formatVmArg).join(' ')),
    error: (...args: unknown[]) => lines.push(args.map(formatVmArg).join(' ')),
  });

  const sandbox = {
    console: safeConsole,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    Date,
  };

  try {
    const context = vm.createContext(sandbox, {
      codeGeneration: { strings: false, wasm: false },
    });
    const script = new vm.Script(code, { filename: 'quiz-snippet.js' });
    script.runInContext(context, { timeout: timeoutMs });
    return { ok: true, output: lines.join('\n').trim() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Execution failed' };
  }
}

function unwrapQuotes(text: string): string {
  const t = text.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function optionMatchesOutput(optionText: string, actualOutput: string): boolean {
  const optNorm = normalizeComparableOutput(unwrapQuotes(optionText));
  const outNorm = normalizeComparableOutput(actualOutput);
  const outRaw = normalizeComparableOutput(unwrapQuotes(actualOutput));
  return Boolean(outNorm) && (optNorm === outNorm || optNorm === outRaw);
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

    let resolvedCorrectIndex = item.correctIndex;
    let verifiedExecution = false;

    const effectiveCodeLang = item.codeLanguage ?? (codeText ? language : undefined);
    const shouldVerifyJsOutput =
      language === 'javascript' &&
      Boolean(codeText) &&
      (item.kind === 'output' || Boolean(item.expectedOutput)) &&
      codeText!.includes('console.log');

    if (shouldVerifyJsOutput && codeText) {
      const sim = runJsSnippetInSandbox(codeText, 250);
      if (!sim.ok || !sim.output) {
        droppedCount += 1;
        continue;
      }

      if (optionMatchesOutput(trimmedOptions[resolvedCorrectIndex], sim.output)) {
        verifiedExecution = true;
      } else {
        const matchingIndices = trimmedOptions
          .map((opt, idx) => (optionMatchesOutput(opt, sim.output) ? idx : -1))
          .filter((idx) => idx !== -1);

        if (matchingIndices.length === 1) {
          resolvedCorrectIndex = matchingIndices[0] as 0 | 1 | 2 | 3;
          verifiedExecution = true;
        } else {
          droppedCount += 1;
          continue;
        }
      }
    }

    seenInBatch.add(qHash);
    valid.push({
      question: item.question.trim(),
      kind: item.kind,
      ...(codeText ? { code: codeText, codeLanguage: effectiveCodeLang ?? language } : {}),
      ...(item.expectedOutput ? { expectedOutput: item.expectedOutput.trim() } : {}),
      options: trimmedOptions,
      correctIndex: resolvedCorrectIndex,
      explanation: item.explanation.trim(),
      difficulty: item.difficulty,
      id: `ai-${qHash.slice(0, 10)}`,
      language,
      questionHash: qHash,
      aiGenerated: true,
      ...(verifiedExecution ? { verifiedExecution: true } : {}),
    });
  }

  return { valid, droppedCount };
}
