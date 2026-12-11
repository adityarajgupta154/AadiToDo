import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { m as motion, useReducedMotion } from 'framer-motion';
import { Button, Card, Mascot, RevealSection, Skeleton } from '@/components/ui';

export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '2.5px solid #1F2430',
  borderRadius: '16px',
  boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,0.8), 0 4px 0 #1F2430',
  fontSize: '12px',
  fontWeight: 700,
  color: '#1F2430',
};

interface ChartCardProps {
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  loading?: boolean;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  emptyActionTo?: string;
  className?: string;
  children: ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  headerRight,
  loading = false,
  empty = false,
  emptyTitle = 'No data yet',
  emptyMessage = 'Start tracking to unlock this chart.',
  emptyActionLabel,
  emptyActionTo,
  className = '',
  children,
}: ChartCardProps) {
  const reduced = useReducedMotion();

  return (
    <RevealSection>
      <Card accent="red" radius="md" className={`flex flex-col ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-extrabold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
        </div>
        {headerRight}
      </div>

      {loading ? (
        <div className="space-y-3 py-4">
          <Skeleton variant="rect" className="h-52" />
        </div>
      ) : empty ? (
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0.08 : 0.25 }}
          className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-poster-border bg-poster-pink/40 px-4 py-8 text-center"
        >
          <Mascot mood="thinking" size="md" />
          <p className="mt-3 font-display text-sm font-bold text-ink">{emptyTitle}</p>
          <p className="mt-1 max-w-xs text-xs text-ink-muted">{emptyMessage}</p>
          {emptyActionLabel && emptyActionTo && (
            <Link to={emptyActionTo} className="mt-3">
              <Button size="sm" variant="primary">
                {emptyActionLabel}
              </Button>
            </Link>
          )}
        </motion.div>
      ) : (
        <div className="min-w-0 flex-1">{children}</div>
      )}
      </Card>
    </RevealSection>
  );
}
