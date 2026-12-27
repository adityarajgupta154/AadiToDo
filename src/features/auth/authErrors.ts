// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-I4ZJUICEPQ
export const WRONG_PASSWORD_SOUND_CODES = new Set<string>([
  'auth/invalid-credential',
  'auth/wrong-password',
  'auth/user-not-found',
  'auth/too-many-requests',
]);

export function shouldPlayWrongPasswordSound(code: string | null | undefined): boolean {
  if (!code) return false;
  return WRONG_PASSWORD_SOUND_CODES.has(code);
}

export function formatFirebaseAuthErrorCode(
  code: string | null | undefined,
  fallbackMessage?: string
): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/user-not-found':
      return 'Account not found. Please check your email address.';
    case 'auth/operation-not-allowed':
      return 'Sign-in is currently disabled for this account.';
    case 'auth/too-many-requests':
      return 'Too many attempts, try later.';
    case 'permission-denied':
      return 'This app is private.';
    default:
      return fallbackMessage || 'Authentication failed. Please try again.';
  }
}

export function resolveAuthSoundConfig(
  settings: { playSound?: boolean; volume?: number } | null | undefined
): { enabled: boolean; volume: number } {
  const rawVolume = typeof settings?.volume === 'number' && !Number.isNaN(settings.volume)
    ? settings.volume
    : 0.85;
  const volume = Math.min(1, Math.max(0, rawVolume));
  return {
    enabled: settings?.playSound !== false && volume > 0,
    volume,
  };
}
