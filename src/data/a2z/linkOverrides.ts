// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-JSW57QKU2L
import { IMPORTED_A2Z_LINKS } from './importedLinks';
import type { A2zLinkOverride, A2zOtherPlatform } from './types';

export const ALLOWED_A2Z_HOSTS = [
  'leetcode.com',
  'takeuforward.org',
  'geeksforgeeks.org',
  'codingninjas.com',
  'youtube.com',
  'github.com',
] as const;

export type AllowedA2zHost = (typeof ALLOWED_A2Z_HOSTS)[number];

export interface UrlValidationResult {
  valid: boolean;
  normalized?: string;
  host?: AllowedA2zHost;
  reason?: string;
}

export function matchesAllowedA2zHost(hostname: string): AllowedA2zHost | null {
  const lower = hostname.toLowerCase();
  for (const allowed of ALLOWED_A2Z_HOSTS) {
    if (lower === allowed || lower === `www.${allowed}` || lower.endsWith(`.${allowed}`)) {
      return allowed;
    }
  }
  return null;
}

/**
 * Validates that a user or imported override URL uses `https://` and targets
 * one of the allowed coding/reference hosts.
 */
export function validateA2zOverrideUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL cannot be empty.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, reason: 'URL exceeds 500 characters.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only https:// URLs are allowed.' };
  }

  const host = matchesAllowedA2zHost(parsed.hostname);
  if (!host) {
    return {
      valid: false,
      reason: `Host "${parsed.hostname}" is not in allowlist (${ALLOWED_A2Z_HOSTS.join(', ')}).`,
    };
  }

  return { valid: true, normalized: parsed.toString(), host };
}

export function detectOtherPlatformFromUrl(url: string | undefined): A2zOtherPlatform {
  if (!url) return 'none';
  const res = validateA2zOverrideUrl(url);
  if (!res.valid) return 'none';
  if (res.host === 'geeksforgeeks.org') return 'gfg';
  if (res.host === 'codingninjas.com') return 'codingninjas';
  return 'none';
}

/**
 * Static default overrides layered on top of auto-verified links and imported JSON.
 * Firestore user overrides take highest precedence when present and valid.
 */
export const DEFAULT_A2Z_LINK_OVERRIDES: Record<string, A2zLinkOverride> = {
  ...IMPORTED_A2Z_LINKS,
};

export function sanitizeLinkOverridesMap(
  raw: Record<string, A2zLinkOverride> | undefined
): Record<string, A2zLinkOverride> {
  if (!raw) return {};
  const clean: Record<string, A2zLinkOverride> = {};
  for (const [itemId, entry] of Object.entries(raw)) {
    if (!entry || typeof entry !== 'object') continue;
    const next: A2zLinkOverride = {};
    if (typeof entry.leetcode === 'string') {
      const check = validateA2zOverrideUrl(entry.leetcode);
      if (check.valid && check.normalized) next.leetcode = check.normalized;
    }
    if (typeof entry.tuf === 'string') {
      const check = validateA2zOverrideUrl(entry.tuf);
      if (check.valid && check.normalized) next.tuf = check.normalized;
    }
    if (next.leetcode || next.tuf) {
      clean[itemId] = next;
    }
  }
  return clean;
}
