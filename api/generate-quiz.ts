// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QTIVPECCZV
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ALL_QUIZ_QUESTIONS } from '../src/data/quizBank/index.ts';
import { getAdminAuth, getAdminFirestore } from './_lib/firebaseAdmin.ts';
import {
  buildBankHashSet,
  DEFAULT_GEMINI_MODEL,
  generateQuizRequestSchema,
  generateValidatedAiQuiz,
  QuizApiError,
} from './_lib/quizGenerator.ts';
import { consumeQuizQuota, type QuotaCheckResult } from './_lib/rateLimiter.ts';

const MAX_BODY_BYTES = 16 * 1024; // 16 KB strict request size cap
let cachedBankHashes: Set<string> | null = null;

function getBankHashes(): Set<string> {
  if (!cachedBankHashes) {
    cachedBankHashes = buildBankHashSet(ALL_QUIZ_QUESTIONS);
  }
  return cachedBankHashes;
}

function parsePositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function resolveAllowedOrigin(
  requestOrigin: string | undefined,
  configuredOrigins: string[],
  allowLocalhost: boolean
): string | null {
  if (!requestOrigin) return null;
  if (configuredOrigins.includes(requestOrigin)) {
    return requestOrigin;
  }
  if (allowLocalhost) {
    try {
      const parsed = new URL(requestOrigin);
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      ) {
        return requestOrigin;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function applySecurityHeaders(res: VercelResponse, allowedOrigin: string | null): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
}

function getHeaderValue(req: VercelRequest, name: string): string | undefined {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0];
  return typeof raw === 'string' ? raw : undefined;
}

export interface GenerateQuizHandlerDeps {
  verifyIdToken?: (token: string) => Promise<{ uid: string; email?: string }>;
  consumeQuota?: (params: {
    uid: string;
    userDailyLimit: number;
    userMinuteLimit: number;
    globalDailyLimit: number;
  }) => Promise<QuotaCheckResult>;
  fetchImpl?: typeof fetch;
  getApiKey?: () => string | undefined;
  getModel?: () => string;
  getOwnerEmail?: () => string | undefined;
  getOwnerUid?: () => string | undefined;
  getAllowedOrigins?: () => string[];
  isLocalhostCorsAllowed?: () => boolean;
  backoffMs?: number;
}

export function createGenerateQuizHandler(deps: GenerateQuizHandlerDeps = {}) {
  return async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
    const allowedOrigins = (
      deps.getAllowedOrigins?.() ??
      (process.env.ALLOWED_ORIGIN ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    const localhostAllowed =
      deps.isLocalhostCorsAllowed?.() ??
      (process.env.VERCEL_ENV !== 'production' && process.env.NODE_ENV !== 'production');

    const reqOrigin = getHeaderValue(req, 'origin');
    const matchedCorsOrigin = resolveAllowedOrigin(reqOrigin, allowedOrigins, localhostAllowed);
    applySecurityHeaders(res, matchedCorsOrigin);

    if (reqOrigin && !matchedCorsOrigin) {
      res.status(403).json({ error: 'Origin not allowed.', code: 'CORS_FORBIDDEN' });
      return;
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST, OPTIONS');
      res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
      return;
    }

    // Request body size limits (both header and parsed JSON payload)
    const contentLengthRaw = getHeaderValue(req, 'content-length');
    if (contentLengthRaw) {
      const byteLength = Number(contentLengthRaw);
      if (Number.isFinite(byteLength) && byteLength > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload too large.', code: 'PAYLOAD_TOO_LARGE' });
        return;
      }
    }

    let rawBody = req.body;
    if (typeof rawBody === 'string') {
      if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload too large.', code: 'PAYLOAD_TOO_LARGE' });
        return;
      }
      try {
        rawBody = JSON.parse(rawBody);
      } catch {
        res.status(400).json({ error: 'Malformed JSON body.', code: 'INVALID_JSON' });
        return;
      }
    } else if (rawBody !== undefined && rawBody !== null) {
      try {
        if (Buffer.byteLength(JSON.stringify(rawBody), 'utf8') > MAX_BODY_BYTES) {
          res.status(413).json({ error: 'Request payload too large.', code: 'PAYLOAD_TOO_LARGE' });
          return;
        }
      } catch {
        res.status(400).json({ error: 'Invalid request body.', code: 'INVALID_JSON' });
        return;
      }
    }

    // Authenticate caller via Firebase ID token
    const authHeader = getHeaderValue(req, 'authorization') ?? '';
    const bearerMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!bearerMatch?.[1]) {
      res.status(401).json({
        error: 'Authentication required. Please sign in first.',
        code: 'UNAUTHENTICATED',
      });
      return;
    }

    const verifier =
      deps.verifyIdToken ??
      (async (token: string) => {
        const decoded = await getAdminAuth().verifyIdToken(token);
        return { uid: decoded.uid, email: decoded.email };
      });

    let decodedUser: { uid: string; email?: string };
    try {
      decodedUser = await verifier(bearerMatch[1].trim());
    } catch {
      res.status(401).json({
        error: 'Session invalid or expired. Please sign in again.',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    // Strict allowlist enforcement (supports comma-separated OWNER_EMAIL list)
    const allowedEmails = (deps.getOwnerEmail?.() ?? process.env.OWNER_EMAIL ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const ownerUid = (deps.getOwnerUid?.() ?? process.env.OWNER_UID ?? '').trim();
    const callerEmail = (decodedUser.email ?? '').trim().toLowerCase();

    if (allowedEmails.length === 0 && !ownerUid) {
      res.status(503).json({ error: 'Server owner policy is not configured.', code: 'SERVER_MISCONFIGURED' });
      return;
    }
    if (
      (allowedEmails.length > 0 && !allowedEmails.includes(callerEmail)) ||
      (ownerUid && decodedUser.uid !== ownerUid)
    ) {
      res.status(403).json({
        error: 'This account is not authorized to generate AI quizzes.',
        code: 'FORBIDDEN_OWNER',
      });
      return;
    }

    // Validate request parameters strictly with Zod
    const parsedReq = generateQuizRequestSchema.safeParse(rawBody);
    if (!parsedReq.success) {
      res.status(400).json({
        error: 'Invalid quiz topic or options. Topic must be 2–60 characters.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    // Read Gemini credentials safely from server env only
    const apiKey = (deps.getApiKey?.() ?? process.env.GEMINI_API_KEY ?? '').trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'AI generator is not configured on the server yet.',
        code: 'AI_UNCONFIGURED',
      });
      return;
    }

    // Per-user + global Firestore transaction rate limit
    const userDailyLimit = parsePositiveIntEnv('QUIZ_USER_DAILY_LIMIT', 20);
    const userMinuteLimit = parsePositiveIntEnv('QUIZ_USER_MINUTE_LIMIT', 5);
    const globalDailyLimit = parsePositiveIntEnv('QUIZ_GLOBAL_DAILY_LIMIT', 100);

    const quotaConsumer =
      deps.consumeQuota ??
      (async (args) =>
        consumeQuizQuota({
          firestore: getAdminFirestore(),
          uid: args.uid,
          userDailyLimit: args.userDailyLimit,
          userMinuteLimit: args.userMinuteLimit,
          globalDailyLimit: args.globalDailyLimit,
        }));

    let quotaResult: QuotaCheckResult;
    try {
      quotaResult = await quotaConsumer({
        uid: decodedUser.uid,
        userDailyLimit,
        userMinuteLimit,
        globalDailyLimit,
      });
    } catch {
      res.status(503).json({
        error: 'Usage limiter unavailable. Try again shortly or pick a bank topic.',
        code: 'QUOTA_ERROR',
      });
      return;
    }

    if (!quotaResult.allowed) {
      if (quotaResult.retryAfterSec) {
        res.setHeader('Retry-After', String(quotaResult.retryAfterSec));
      }
      const rateMsg =
        quotaResult.reason === 'minute'
          ? 'Thoda ruko — 1 minute mein max 5 AI quizzes allowed hain.'
          : 'Aaj ki AI quiz limit complete ho gayi hai! Bank topics offline try karo.';
      res.status(429).json({
        error: rateMsg,
        code: 'RATE_LIMITED',
        reason: quotaResult.reason,
        retryAfterSec: quotaResult.retryAfterSec,
      });
      return;
    }

    // Generate + Zod repair + snippet safety validation + bank/recent dedupe
    const model = deps.getModel?.() ?? (process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL);
    try {
      const quiz = await generateValidatedAiQuiz({
        request: parsedReq.data,
        apiKey,
        model,
        bankHashes: getBankHashes(),
        fetchImpl: deps.fetchImpl,
        backoffMs: deps.backoffMs,
      });

      res.status(200).json({
        ...quiz,
        usage: {
          dailyCount: quotaResult.nextUserUsage.dailyCount,
          dailyLimit: quotaResult.nextUserUsage.dailyLimit,
          minuteCount: quotaResult.nextUserUsage.minuteCount,
          minuteLimit: quotaResult.nextUserUsage.minuteLimit,
        },
      });
    } catch (err) {
      if (err instanceof QuizApiError) {
        res.status(err.status).json({ error: err.message, code: err.code });
        return;
      }
      res.status(500).json({
        error: 'Unable to generate quiz right now. Try a bank topic instead.',
        code: 'INTERNAL_ERROR',
      });
    }
  };
}

export default createGenerateQuizHandler();
