import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { OrbitText } from '@/motion';
import { Button } from './Button';
import { Card } from './Card';
import { Mascot } from './Mascot';

export type EmptyIllustration = 'roadmap' | 'dsa' | 'projects' | 'logs' | 'resources' | 'search';

const ORBIT_HINTS: Record<EmptyIllustration, string> = {
  roadmap: 'SEED YOUR 24-WEEK MISSION • START DAY ONE',
  dsa: 'SOLVE ONE PROBLEM TODAY • BUILD PATTERN SPEED',
  projects: 'SHIP REAL AI BUILDS • FILL YOUR PORTFOLIO',
  logs: 'LOG 30 MINUTES TODAY • PROTECT YOUR STREAK',
  resources: 'ADD GUIDES & LINKS • CURATE YOUR TOOLKIT',
  search: 'TRY ANOTHER KEYWORD • RESET ACTIVE FILTERS',
};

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
  orbitHint,
  actionLabel,
  actionTo,
  onAction,
  className = '',
}: EmptyStateProps) {
  const reduced = useReducedMotion();
  const mood = illustration === 'search' ? 'thinking' : 'sleepy';
  const ringText = orbitHint ?? ORBIT_HINTS[illustration];

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
    >
      <Card accent="red" className={`comic-halftone-red py-10 text-center ${className}`}>
        <div className="flex justify-center">
          <OrbitText
            text={ringText}
            radius={58}
            speed={22}
            fontSize={7.5}
            colour="#D7263D"
            ariaLabel={ringText}
          >
            <Mascot mood={mood} size="md" />
          </OrbitText>
        </div>
        <h3 className="mt-3 font-display text-lg font-extrabold text-ink">{title}</h3>
        <p className="mx-auto mt-1 max-w-md text-xs font-medium leading-relaxed text-ink-muted">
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
