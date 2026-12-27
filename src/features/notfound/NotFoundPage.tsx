// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-PZ3KOD4ZA7
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { MarkerButton, PaperCard, StickerBadge } from '@/components/notebook';
import { Mascot } from '@/components/ui';
import { ERROR_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="notebook-desk-bg min-h-dvh-fallback flex items-center justify-center px-4 py-10">
      <PaperCard tint="paper" hero padding="lg" className="w-full max-w-lg text-center">
        <StickerBadge tone="yellow">404 · Page Missing</StickerBadge>

        <div className="mt-5 flex justify-center">
          <Mascot
            mood="sleepy"
            size="xl"
            speech={ERROR_COPY.notFoundTitle}
            speechPlacement="top"
          />
        </div>

        <h1 className="mt-4 font-hand text-4xl font-bold text-nb-ink">Page Not Found</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-nb-ink-2">
          {ERROR_COPY.notFoundSubtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to={user ? '/' : '/login'}>
            <MarkerButton size="md" variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              {user ? 'Back to Dashboard' : 'Go to Login'}
            </MarkerButton>
          </Link>
          {user && (
            <Link to="/roadmap">
              <MarkerButton size="md" variant="secondary" leftIcon={<Compass className="h-4 w-4" />}>
                Open Roadmap
              </MarkerButton>
            </Link>
          )}
        </div>
      </PaperCard>
    </div>
  );
}
