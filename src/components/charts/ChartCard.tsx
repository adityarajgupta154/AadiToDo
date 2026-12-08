import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { Button, Card, RevealSection, Skeleton } from '@/components/ui';

export const CHART_TOOLTIP_STYLE: CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #F2B8C0',
  borderRadius: '12px',
  boxShadow: '0 6px 20px rgba(0, 0, 0, 0.08)',
  fontSize: '12px',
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
          className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-poster-border bg-poster-pink/40 px-4 py-10 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-month-1-tint shadow-sm">
            <BarChart3 className="h-6 w-6 text-brand-red" aria-hidden="true" />
          </div>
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
