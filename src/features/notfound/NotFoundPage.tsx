import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { PosterBackground } from '@/components/layout';
import { Button, Card, Mascot } from '@/components/ui';
import { ERROR_COPY } from '@/data/copy';
import { useAuth } from '@/features/auth/useAuth';

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-dvh-fallback relative flex items-center justify-center bg-poster-bg px-4 py-10 dark:bg-[#0B1020]">
      <PosterBackground />
      <Card
        accent="red"
        radius="lg"
        variant="sticker"
        className="comic-halftone-red relative z-10 w-full max-w-lg text-center"
      >
        <div className="inline-flex items-center rounded-full border-2 border-[#1F2430] bg-month-2-tint px-3 py-1 font-comic text-sm tracking-wider text-ink shadow-sticker-sm">
          404 · SECTOR MISSING
        </div>

        <div className="mt-5 flex justify-center">
          <Mascot
            mood="sleepy"
            size="xl"
            speech={ERROR_COPY.notFoundTitle}
            speechPlacement="top"
          />
        </div>

        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink sm:text-3xl">
          Page Not Found
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm font-medium text-ink-muted">
          {ERROR_COPY.notFoundSubtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link to={user ? '/' : '/login'}>
            <Button size="lg" variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              {user ? 'Back to Dashboard' : 'Go to Login'}
            </Button>
          </Link>
          {user && (
            <Link to="/roadmap">
              <Button size="lg" variant="outline" leftIcon={<Compass className="h-4 w-4" />}>
                Open Roadmap
              </Button>
            </Link>
          )}
        </div>
      </Card>
    </div>
  );
}
