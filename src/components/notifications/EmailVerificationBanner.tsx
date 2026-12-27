// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-GUKZGMCXC2
import { useState } from 'react';
import { MailCheck, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Non-blocking prompt shown when the signed-in owner account has not yet
 * verified its email address in Firebase Auth.
 */
export function EmailVerificationBanner() {
  const { user, emailVerified, resendVerificationEmail, refreshEmailVerification } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  if (!user || emailVerified) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerificationEmail();
    } finally {
      setSending(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await refreshEmailVerification();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/70 bg-amber-50/90 px-4 py-3 text-amber-950 shadow-sm dark:border-amber-600/60 dark:bg-amber-950/35 dark:text-amber-100"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-xs sm:text-sm">
          <p className="font-bold">Verify your email address</p>
          <p className="text-amber-900/80 dark:text-amber-200/80">
            Send a verification link to your inbox and confirm your account before enabling strict{' '}
            <code className="rounded bg-amber-900/10 px-1 py-0.5 font-mono text-[11px]">
              email_verified
            </code>{' '}
            checks in Firestore rules.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={handleResend}
          disabled={sending}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-amber-700 disabled:opacity-60 sm:min-h-[36px]"
        >
          <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{sending ? 'Sending...' : 'Resend verification'}</span>
        </button>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={checking}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-500/50 bg-white/80 px-3 py-1.5 text-xs font-bold text-amber-950 transition-colors hover:bg-white disabled:opacity-60 dark:bg-amber-900/40 dark:text-amber-100 dark:hover:bg-amber-900/60 sm:min-h-[36px]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{checking ? 'Checking...' : "I've verified"}</span>
        </button>
      </div>
    </div>
  );
}
