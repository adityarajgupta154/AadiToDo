// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-CXCHCT3NM6
export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'unsupported';

/**
 * Shares progress summary using the Web Share API with clipboard fallback.
 */
export async function shareProgressSummary({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url?: string;
}): Promise<ShareOutcome> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      return 'copied';
    } catch {
      return 'unsupported';
    }
  }

  return 'unsupported';
}
