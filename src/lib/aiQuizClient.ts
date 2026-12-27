// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-VJAY4LAKSG
import { getFirebaseAuth } from '@/lib/firebase';
import type { QuizQuestion } from '@/data/quizBank/types';
import type { QuizDifficultyMode, QuizLanguage } from '@/types';
import type { AllowedDsaTopic, QuizExplanationStyle } from '@/utils/aiQuizShared';

export type AiQuizErrorCode =
  | 'OFFLINE'
  | 'NOT_LOGGED_IN'
  | 'RATE_LIMITED'
  | 'AI_BUSY'
  | 'AI_TIMEOUT'
  | 'NOT_PROGRAMMING_TOPIC'
  | 'NETWORK_ERROR'
  | 'UNAVAILABLE';

export class AiQuizClientError extends Error {
  code: AiQuizErrorCode;
  retryAfterSec?: number;

  constructor(code: AiQuizErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

export interface GenerateAiQuizClientResponse {
  questions: QuizQuestion[];
  dsaTopics: AllowedDsaTopic[];
  modelUsed: string;
  generatedAt: string;
  usage?: {
    dailyCount: number;
    dailyLimit: number;
    minuteCount: number;
    minuteLimit: number;
  };
}

export async function fetchGeneratedAiQuiz(params: {
  language: QuizLanguage;
  topic: string;
  difficulty: QuizDifficultyMode;
  avoidHashes?: string[];
  explanationStyle?: QuizExplanationStyle;
  signal?: AbortSignal;
}): Promise<GenerateAiQuizClientResponse> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new AiQuizClientError(
      'OFFLINE',
      'Internet connection off hai! Offline mein bank topics practice kar sakte ho.'
    );
  }

  const auth = await getFirebaseAuth();
  const currentUser = auth?.currentUser ?? null;
  if (!currentUser) {
    throw new AiQuizClientError(
      'NOT_LOGGED_IN',
      'AI quiz generate karne ke liye signed in hona zaroori hai.'
    );
  }

  const body = JSON.stringify({
    language: params.language,
    topic: params.topic,
    difficulty: params.difficulty,
    count: 5,
    avoidHashes: (params.avoidHashes ?? []).slice(0, 30),
    explanationStyle: params.explanationStyle ?? 'hinglish',
  });

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(new Error('TIMEOUT')), 15_500);
  const onExternalAbort = () => controller.abort(params.signal?.reason);
  params.signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    let token = await currentUser.getIdToken(false);
    let response = await fetch('/api/generate-quiz', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body,
      signal: controller.signal,
    });

    // Automatic single token refresh if ID token expired
    if (response.status === 401) {
      token = await currentUser.getIdToken(true);
      response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
        signal: controller.signal,
      });
    }

    let json: Record<string, unknown> = {};
    try {
      json = (await response.json()) as Record<string, unknown>;
    } catch {
      json = {};
    }

    if (!response.ok) {
      const serverCode = typeof json.code === 'string' ? json.code : '';
      const serverMsg = typeof json.error === 'string' ? json.error : '';
      const retryAfter = typeof json.retryAfterSec === 'number' ? json.retryAfterSec : undefined;

      if (response.status === 401) {
        throw new AiQuizClientError(
          'NOT_LOGGED_IN',
          serverMsg || 'Session expired. Please sign in again.'
        );
      }
      if (response.status === 429) {
        throw new AiQuizClientError(
          'RATE_LIMITED',
          serverMsg || 'Daily AI quiz limit reached. Try a bank topic offline!',
          retryAfter
        );
      }
      if (serverCode === 'NOT_PROGRAMMING_TOPIC') {
        throw new AiQuizClientError(
          'NOT_PROGRAMMING_TOPIC',
          serverMsg || 'Yeh Java programming topic nahi lag raha.'
        );
      }
      if (serverCode === 'AI_TIMEOUT' || response.status === 504) {
        throw new AiQuizClientError(
          'AI_TIMEOUT',
          serverMsg || 'AI took too long to respond. Try a nearby bank topic!'
        );
      }
      if (response.status === 503 || serverCode === 'AI_BUSY') {
        throw new AiQuizClientError(
          'AI_BUSY',
          serverMsg || 'AI abhi busy hai, thodi der baad try karo.'
        );
      }
      throw new AiQuizClientError(
        'UNAVAILABLE',
        serverMsg || 'AI quiz generate nahi ho paaya. Bank topic try karo!'
      );
    }

    const questions = Array.isArray(json.questions)
      ? (json.questions as QuizQuestion[]).map((q) => ({ ...q, aiGenerated: true }))
      : [];
    const dsaTopics = Array.isArray(json.dsaTopics) ? (json.dsaTopics as AllowedDsaTopic[]) : [];

    return {
      questions,
      dsaTopics,
      modelUsed: typeof json.modelUsed === 'string' ? json.modelUsed : 'gemini-3.5-flash-lite',
      generatedAt: typeof json.generatedAt === 'string' ? json.generatedAt : new Date().toISOString(),
      usage: json.usage as GenerateAiQuizClientResponse['usage'],
    };
  } catch (err) {
    if (err instanceof AiQuizClientError) throw err;
    if (controller.signal.aborted) {
      const reason = controller.signal.reason;
      if (reason instanceof Error && reason.message === 'TIMEOUT') {
        throw new AiQuizClientError(
          'AI_TIMEOUT',
          'AI 15s mein respond nahi kar paaya — nearby bank topic try karo!'
        );
      }
      throw new AiQuizClientError('AI_TIMEOUT', 'Request cancelled.');
    }
    throw new AiQuizClientError(
      'NETWORK_ERROR',
      'Network error aaya — bank topics offline hamesha ready hain!'
    );
  } finally {
    window.clearTimeout(timeoutId);
    params.signal?.removeEventListener('abort', onExternalAbort);
  }
}
