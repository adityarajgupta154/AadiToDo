// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-763V4DF4NE
import type { Difficulty, TaskType } from '@/types';
import type { MonthNumber } from './monthThemes';

/**
 * Inflated 3D toy + comic-ink SVG icon tiles with consistent top-left highlight & bottom lip depth.
 */

export function TaskTypeIllustration({
  type,
  size = 24,
  className = '',
}: {
  type: TaskType;
  size?: number;
  className?: string;
}) {
  if (type === 'study') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="6" width="30" height="27" rx="9" fill="#93C5FD" stroke="#1F2430" strokeWidth="2.2" />
        <rect x="3" y="3" width="30" height="27" rx="9" fill="#EBF3FF" stroke="#1F2430" strokeWidth="2.2" />
        <path d="M8 7 H18" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M10 12.5 C13.5 11.5, 16 12.5, 18 14.5 C20 12.5, 22.5 11.5, 26 12.5 V23.5 C22.5 22.5, 20 23, 18 24.5 C16 23, 13.5 22.5, 10 23.5 Z"
          fill="#3B82F6"
          stroke="#1F2430"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <line x1="18" y1="14.5" x2="18" y2="24.5" stroke="#FFFFFF" strokeWidth="1.8" />
      </svg>
    );
  }

  if (type === 'practice') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="6" width="30" height="27" rx="9" fill="#FCD34D" stroke="#1F2430" strokeWidth="2.2" />
        <rect x="3" y="3" width="30" height="27" rx="9" fill="#FFF7DE" stroke="#1F2430" strokeWidth="2.2" />
        <path d="M8 7 H18" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M19.5 7.5 L12 18 H18 L16.5 26 L24 15.5 H18 Z"
          fill="#F59E0B"
          stroke="#1F2430"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === 'build') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="6" width="30" height="27" rx="9" fill="#FDA4AF" stroke="#1F2430" strokeWidth="2.2" />
        <rect x="3" y="3" width="30" height="27" rx="9" fill="#FDEEEF" stroke="#1F2430" strokeWidth="2.2" />
        <path d="M8 7 H18" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M13.5 12 L9 17 L13.5 22 M22.5 12 L27 17 L22.5 22"
          stroke="#D7263D"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="19.5" y1="11" x2="16.5" y2="23" stroke="#1F2430" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="6" width="30" height="27" rx="9" fill="#86EFAC" stroke="#1F2430" strokeWidth="2.2" />
      <rect x="3" y="3" width="30" height="27" rx="9" fill="#EBF8ED" stroke="#1F2430" strokeWidth="2.2" />
      <path d="M8 7 H18" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M23.5 14 A6.5 6.5 0 1 0 24 19"
        stroke="#22A648"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <polygon points="25,10 26.5,15.5 20.5,14.5" fill="#22A648" stroke="#1F2430" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Glossy 3D comic sticker faces: Easy (mint smile), Medium (gold smirk), Hard (crimson boss flame).
 */
export function DifficultyIllustration({
  difficulty,
  size = 20,
  className = '',
}: {
  difficulty: Difficulty;
  size?: number;
  className?: string;
}) {
  if (difficulty === 'Easy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 30 30"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle cx="15" cy="17" r="11" fill="#22C55E" stroke="#1F2430" strokeWidth="2" />
        <circle cx="15" cy="14" r="11" fill="#86EFAC" stroke="#1F2430" strokeWidth="2" />
        <path d="M9 8.5 Q12 6 16 6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="11.5" cy="12.5" r="1.6" fill="#1F2430" />
        <circle cx="18.5" cy="12.5" r="1.6" fill="#1F2430" />
        <path d="M10.5 16.8 Q15 20.8 19.5 16.8" stroke="#1F2430" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (difficulty === 'Medium') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 30 30"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle cx="15" cy="17" r="11" fill="#D97706" stroke="#1F2430" strokeWidth="2" />
        <circle cx="15" cy="14" r="11" fill="#FDE047" stroke="#1F2430" strokeWidth="2" />
        <path d="M9 8.5 Q12 6 16 6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="11.5" cy="12.5" r="1.6" fill="#1F2430" />
        <path d="M16.5 12 H20.5" stroke="#1F2430" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M11 17.5 Q15 16.5 19 18" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 30 30"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M15 4.5 C17.5 8.5 22.5 10.5 23 16.5 C23.5 22.5 19.5 26.5 15 26.5 C10.5 26.5 6.5 22.5 7 16.5 C7.5 12.5 10 10.5 11 8.5 C11.5 11.5 13 12 13 12 C13 9 14 6.5 15 4.5 Z"
        fill="#991B1B"
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M15 2.5 C17.5 6.5 22.5 8.5 23 14.5 C23.5 20.5 19.5 24.5 15 24.5 C10.5 24.5 6.5 20.5 7 14.5 C7.5 10.5 10 8.5 11 6.5 C11.5 9.5 13 10 13 10 C13 7 14 4.5 15 2.5 Z"
        fill="#EF4444"
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12.5" cy="16" r="1.6" fill="#FFFDF5" />
      <circle cx="17.5" cy="16" r="1.6" fill="#FFFDF5" />
      <path d="M12.5 20.2 H17.5" stroke="#FFFDF5" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

const MONTH_LIP: Record<MonthNumber, string> = {
  1: '#FDA4AF',
  2: '#FCD34D',
  3: '#93C5FD',
  4: '#C4B5FD',
  5: '#86EFAC',
  6: '#67E8F9',
};

/**
 * Inflated 3D icon tiles for Months 1..6 cards with glossy highlight + bottom lip.
 */
export function MonthStickerIllustration({
  month,
  size = 36,
  className = '',
}: {
  month: MonthNumber;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="6" width="36" height="33" rx="11" fill={MONTH_LIP[month]} stroke="#1F2430" strokeWidth="2.4" />
      <rect x="3" y="3" width="36" height="33" rx="11" fill="#FFFFFF" stroke="#1F2430" strokeWidth="2.4" />
      <path d="M9 7.5 H22" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
      {month === 1 && (
        <>
          <rect x="10" y="11" width="22" height="14" rx="3.5" fill="#FADADF" stroke="#1F2430" strokeWidth="2" />
          <path d="M14 16.5 L17 18.5 L14 20.5 M19 20.5 H24" stroke="#D7263D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 28 H33" stroke="#1F2430" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {month === 2 && (
        <>
          <polygon points="21,9 30,14 30,25 21,30 12,25 12,14" fill="#FDECB8" stroke="#1F2430" strokeWidth="2" />
          <path d="M12 14 L21 19 L30 14 M21 19 V30" stroke="#D97706" strokeWidth="2.2" />
        </>
      )}
      {month === 3 && (
        <>
          <circle cx="21" cy="20" r="9" fill="#D6E6FF" stroke="#1F2430" strokeWidth="2" />
          <circle cx="17.5" cy="17" r="2.2" fill="#2563EB" />
          <circle cx="25" cy="17" r="2.2" fill="#2563EB" />
          <circle cx="21" cy="24" r="2.2" fill="#2563EB" />
          <path d="M17.5 17 L25 17 L21 24 Z" stroke="#1F2430" strokeWidth="1.6" />
        </>
      )}
      {month === 4 && (
        <>
          <path d="M11 27 L17 20 L22 23 L30 12" stroke="#7C3AED" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="30" cy="12" r="3.2" fill="#F5B301" stroke="#1F2430" strokeWidth="1.8" />
          <path d="M10 29 H31" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {month === 5 && (
        <>
          <path
            d="M21 8 L24 16.5 L32.5 19.5 L24 22.5 L21 31 L18 22.5 L9.5 19.5 L18 16.5 Z"
            fill="#34A853"
            stroke="#1F2430"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="30" cy="11" r="2.5" fill="#F5B301" stroke="#1F2430" strokeWidth="1.4" />
        </>
      )}
      {month === 6 && (
        <>
          <path
            d="M21 8 C26 12 28 18 26 26 H16 C14 18 16 12 21 8 Z"
            fill="#22B8CF"
            stroke="#1F2430"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="21" cy="17" r="2.5" fill="#FFFFFF" stroke="#1F2430" strokeWidth="1.6" />
          <path d="M18 28 L21 32 L24 28" fill="#F59E0B" stroke="#1F2430" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function ProjectStickerIllustration({
  size = 34,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 38 38"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="6" width="32" height="29" rx="10" fill="#FCD34D" stroke="#1F2430" strokeWidth="2.2" />
      <rect x="3" y="3" width="32" height="29" rx="10" fill="#FFF7DE" stroke="#1F2430" strokeWidth="2.2" />
      <path d="M8 7 H19" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M19 8 C24 12 25 18 23 24 H15 C13 18 14 12 19 8 Z"
        fill="#D7263D"
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="16" r="2.3" fill="#FFFDF5" stroke="#1F2430" strokeWidth="1.4" />
      <path d="M16.5 25 L19 29 L21.5 25" fill="#F5B301" stroke="#1F2430" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Inflated 3D Streak Flame hero tile.
 */
export function StreakFlame3D({
  size = 28,
  active = true,
  className = '',
}: {
  size?: number;
  active?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="3"
        y="5.5"
        width="30"
        height="27"
        rx="10"
        fill={active ? '#991B1B' : '#94A3B8'}
        stroke="#1F2430"
        strokeWidth="2.2"
      />
      <rect
        x="3"
        y="3"
        width="30"
        height="27"
        rx="10"
        fill={active ? '#FFF1F2' : '#F1F5F9'}
        stroke="#1F2430"
        strokeWidth="2.2"
      />
      <path d="M8 6.5 H18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M18 7.5 C21 11.5 25.5 13 25 19 C24.5 23.8 21.5 26 18 26 C14.5 26 11.2 23.2 11.5 18.5 C11.8 15 14 13 15 11 C15.2 13.5 16.5 14 16.5 14 C16.5 11.5 17 9 18 7.5 Z"
        fill={active ? '#D7263D' : '#94A3B8'}
        stroke="#1F2430"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M18 15 C19.5 17 21 18.5 20.8 21 C20.5 23 19.3 24 18 24 C16.7 24 15.2 22.8 15.4 20.5 C15.5 18.5 17 17 18 15 Z"
        fill={active ? '#F5B301' : '#CBD5E1'}
      />
    </svg>
  );
}

/**
 * Inflated 3D Golden Trophy tile.
 */
export function Trophy3D({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="5.5" width="30" height="27" rx="10" fill="#B57700" stroke="#1F2430" strokeWidth="2.2" />
      <rect x="3" y="3" width="30" height="27" rx="10" fill="#FFF9E6" stroke="#1F2430" strokeWidth="2.2" />
      <path d="M8 6.5 H18" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 10 H24 V16 C24 19.5 21.3 22 18 22 C14.7 22 12 19.5 12 16 V10 Z" fill="#F5B301" stroke="#1F2430" strokeWidth="1.8" />
      <path d="M12 11.5 H9.5 C8.5 11.5 8.5 15.5 11 16" stroke="#1F2430" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M24 11.5 H26.5 C27.5 11.5 27.5 15.5 25 16" stroke="#1F2430" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 22 V25 M13.5 25.5 H22.5" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
      <path d="M15 12.5 L16 14.5" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Inflated 3D Notification Bell icon.
 */
export function Bell3D({
  size = 22,
  urgent = false,
  className = '',
}: {
  size?: number;
  urgent?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M14 4.5 C9.8 4.5 7 7.6 7 12 V16.2 L5.2 18.8 C4.8 19.4 5.2 20.2 6 20.2 H22 C22.8 20.2 23.2 19.4 22.8 18.8 L21 16.2 V12 C21 7.6 18.2 4.5 14 4.5 Z"
        fill={urgent ? '#D7263D' : '#F5B301'}
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M10.5 9 C11.2 7.5 12.3 6.8 13.5 6.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
      <circle cx="14" cy="22.5" r="2.2" fill="#F5B301" stroke="#1F2430" strokeWidth="1.8" />
    </svg>
  );
}
