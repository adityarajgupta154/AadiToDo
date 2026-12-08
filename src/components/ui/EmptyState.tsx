import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from './Button';
import { Card } from './Card';

export type EmptyIllustration = 'roadmap' | 'dsa' | 'projects' | 'logs' | 'resources' | 'search';

export interface EmptyStateProps {
  illustration?: EmptyIllustration;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
}

function MiniIllustration({ kind }: { kind: EmptyIllustration }) {
  return (
    <svg
      viewBox="0 0 88 72"
      className="mx-auto h-16 w-20"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="8"
        y="10"
        width="72"
        height="52"
        rx="14"
        className="fill-month-1-tint stroke-poster-border"
        strokeWidth="2"
      />
      <circle cx="24" cy="24" r="5" fill="#F5B301" opacity="0.85" />
      <rect x="34" y="21" width="32" height="6" rx="3" fill="#D7263D" opacity="0.25" />
      <rect x="20" y="37" width="48" height="6" rx="3" fill="#D7263D" opacity="0.18" />
      <rect x="20" y="48" width="32" height="5" rx="2.5" fill="#F5B301" opacity="0.4" />
      {kind === 'dsa' && (
        <circle cx="66" cy="52" r="10" fill="#D7263D" />
      )}
      {kind === 'dsa' && (
        <path
          d="M62 52L65 55L71 49"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === 'search' && (
        <circle cx="64" cy="50" r="8" fill="#FFFFFF" stroke="#D7263D" strokeWidth="2.5" />
      )}
      {kind === 'projects' && (
        <polygon points="65,41 73,57 57,57" fill="#F5B301" />
      )}
    </svg>
  );
}

export function EmptyState({
  illustration = 'roadmap',
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  className = '',
}: EmptyStateProps) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
    >
      <Card accent="red" className={`py-10 text-center ${className}`}>
        <MiniIllustration kind={illustration} />
        <h3 className="mt-3 font-display text-base font-extrabold text-ink">{title}</h3>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
          {description}
        </p>
        {actionLabel && actionTo && (
          <div className="mt-4">
            <Link to={actionTo}>
              <Button size="sm" variant="primary">
                {actionLabel}
              </Button>
            </Link>
          </div>
        )}
        {actionLabel && !actionTo && onAction && (
          <div className="mt-4">
            <Button size="sm" variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          </div>
        )}
      </Card>
    </motion.div>
  );
}
