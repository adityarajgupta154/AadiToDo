// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-UFZAXAAGNQ
import { Link } from 'react-router-dom';
import { m as motion, useReducedMotion } from 'framer-motion';
import { Button } from './Button';
import { Card } from './Card';
import { Mascot } from './Mascot';

export type EmptyIllustration = 'roadmap' | 'dsa' | 'projects' | 'logs' | 'resources' | 'search';

export interface EmptyStateProps {
  illustration?: EmptyIllustration;
  title: string;
  description: string;
  orbitHint?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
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
  const mood = illustration === 'search' ? 'thinking' : 'sleepy';

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
    >
      <Card accent="none" className={`bg-nb-paper py-10 text-center ${className}`}>
        <div className="flex justify-center">
          <Mascot mood={mood} size="md" />
        </div>
        <h3 className="mt-3 font-heading text-lg font-bold text-nb-ink">{title}</h3>
        <p className="mx-auto mt-1 max-w-md text-xs font-medium leading-relaxed text-nb-ink-2">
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
