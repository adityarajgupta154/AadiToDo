export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circle' | 'rect' | 'card';
}

export function Skeleton({ className = '', variant = 'rect' }: SkeletonProps) {
  const base = 'skeleton-shimmer relative overflow-hidden rounded-xl border border-[#1F2430]/10 bg-[#F9E8EA] shadow-toy-inset';

  if (variant === 'circle') {
    return <div className={`${base} h-10 w-10 rounded-full ${className}`} aria-hidden="true" />;
  }
  if (variant === 'text') {
    return <div className={`${base} h-4 w-full rounded-lg ${className}`} aria-hidden="true" />;
  }
  if (variant === 'card') {
    return (
      <div
        className="toy-card rounded-poster border-[#1F2430]/20 bg-white p-5 dark:border-navy-border dark:bg-navy-card"
        aria-hidden="true"
      >
        <div className="flex items-center justify-between gap-3">
          <div className={`${base} h-5 w-1/3 rounded-md`} />
          <div className={`${base} h-5 w-16 rounded-full`} />
        </div>
        <div className="mt-4 space-y-2.5">
          <div className={`${base} h-3.5 w-full rounded-md`} />
          <div className={`${base} h-3.5 w-5/6 rounded-md`} />
          <div className={`${base} h-3.5 w-2/3 rounded-md`} />
        </div>
      </div>
    );
  }

  return <div className={`${base} h-24 w-full rounded-poster-sm ${className}`} aria-hidden="true" />;
}
