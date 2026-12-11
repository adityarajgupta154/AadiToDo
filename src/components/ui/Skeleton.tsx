import { useEffect } from 'react';
import { notifyRouteSuspensePending } from '@/lib/routeProgress';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circle' | 'rect' | 'card';
}

const SHIMMER_BASE =
  'skeleton-shimmer relative overflow-hidden rounded-xl border border-[#1F2430]/10 bg-[#F9E8EA] shadow-toy-inset dark:border-white/10 dark:bg-[#1e263b]';

export function Skeleton({ className = '', variant = 'rect' }: SkeletonProps) {
  if (variant === 'circle') {
    return (
      <div className={`${SHIMMER_BASE} h-10 w-10 rounded-full ${className}`} aria-hidden="true" />
    );
  }
  if (variant === 'text') {
    return (
      <div className={`${SHIMMER_BASE} h-4 w-full rounded-lg ${className}`} aria-hidden="true" />
    );
  }
  if (variant === 'card') {
    return <SkeletonCard className={className} />;
  }

  return (
    <div
      className={`${SHIMMER_BASE} h-24 w-full rounded-poster-sm ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div
      className={`toy-card rounded-poster border-[#1F2430]/20 bg-white p-5 dark:border-navy-border dark:bg-navy-card ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-3">
        <div className={`${SHIMMER_BASE} h-5 w-1/3 rounded-md`} />
        <div className={`${SHIMMER_BASE} h-5 w-16 rounded-full`} />
      </div>
      <div className="mt-4 space-y-2.5">
        <div className={`${SHIMMER_BASE} h-3.5 w-full rounded-md`} />
        <div className={`${SHIMMER_BASE} h-3.5 w-5/6 rounded-md`} />
        <div className={`${SHIMMER_BASE} h-3.5 w-2/3 rounded-md`} />
      </div>
    </div>
  );
}

export function SkeletonRow({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-[#1F2430]/15 bg-white px-4 py-3 dark:border-navy-border dark:bg-navy-card ${className}`}
      aria-hidden="true"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className={`${SHIMMER_BASE} h-6 w-6 shrink-0 rounded-lg`} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className={`${SHIMMER_BASE} h-4 w-2/3 rounded-md`} />
          <div className={`${SHIMMER_BASE} h-3 w-1/3 rounded-md`} />
        </div>
      </div>
      <div className={`${SHIMMER_BASE} h-6 w-16 shrink-0 rounded-full`} />
    </div>
  );
}

export function SkeletonStats({ count = 4, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4 ${className}`} aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="toy-card rounded-poster border-[#1F2430]/18 bg-white p-4 dark:border-navy-border dark:bg-navy-card"
        >
          <div className="flex items-center justify-between gap-2">
            <div className={`${SHIMMER_BASE} h-3.5 w-20 rounded-md`} />
            <div className={`${SHIMMER_BASE} h-7 w-7 rounded-lg`} />
          </div>
          <div className={`${SHIMMER_BASE} mt-3 h-7 w-16 rounded-lg`} />
          <div className={`${SHIMMER_BASE} mt-2 h-2 w-full rounded-full`} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart({ className = '' }: { className?: string }) {
  return (
    <div
      className={`toy-card rounded-poster border-[#1F2430]/20 bg-white p-5 dark:border-navy-border dark:bg-navy-card ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-3">
        <div className={`${SHIMMER_BASE} h-5 w-40 rounded-md`} />
        <div className={`${SHIMMER_BASE} h-6 w-20 rounded-full`} />
      </div>
      <div className="mt-5 flex h-44 items-end gap-2.5 px-2">
        {[52, 76, 42, 88, 64, 92, 58, 70].map((h, i) => (
          <div
            key={i}
            className={`${SHIMMER_BASE} flex-1 rounded-t-xl`}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Layout-preserving route transition fallback used by `<Suspense>` inside the app so navigating
 * never flashes a full-screen spinner or causes cumulative layout shift.
 */
export function RouteSkeletonFallback() {
  useEffect(() => {
    notifyRouteSuspensePending(true);
    return () => notifyRouteSuspensePending(false);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading route"
      data-testid="route-skeleton-fallback"
      className="min-h-dvh-fallback bg-poster-bg dark:bg-[#0B1020]"
    >
      {/* Reserved navbar bar placeholder height matching desktop & mobile headers */}
      <div className="h-14 border-b-2 border-[#1F2430]/10 bg-white/95 dark:border-white/10 dark:bg-[#111726]/95 md:h-16" />
      <main className="mx-auto max-w-[1200px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className={`${SHIMMER_BASE} h-20 w-full rounded-poster`} />
        <SkeletonStats />
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="space-y-2.5">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </main>
    </div>
  );
}
