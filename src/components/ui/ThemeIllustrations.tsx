import type { Difficulty, TaskType } from '@/types';
import type { MonthNumber } from './monthThemes';

/**
 * Custom playful comic-ink SVG illustrations for task types, DSA difficulties, months, and projects.
 */

export function TaskTypeIllustration({
  type,
  size = 22,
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
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="3" width="26" height="26" rx="8" fill="#EBF3FF" stroke="#1F2430" strokeWidth="2" />
        <path
          d="M9 11 C12 10, 14 11, 16 12.5 C18 11, 20 10, 23 11 V22 C20 21, 18 21.5, 16 23 C14 21.5, 12 21, 9 22 Z"
          fill="#3B82F6"
          stroke="#1F2430"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line x1="16" y1="12.5" x2="16" y2="23" stroke="#FFFFFF" strokeWidth="1.6" />
      </svg>
    );
  }

  if (type === 'practice') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="3" width="26" height="26" rx="8" fill="#FFF7DE" stroke="#1F2430" strokeWidth="2" />
        <path
          d="M17 7 L10 17 H16 L15 25 L22 15 H16 Z"
          fill="#F59E0B"
          stroke="#1F2430"
          strokeWidth="1.8"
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
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="3" y="3" width="26" height="26" rx="8" fill="#FDEEEF" stroke="#1F2430" strokeWidth="2" />
        <path
          d="M12 11 L8 16 L12 21 M20 11 L24 16 L20 21"
          stroke="#D7263D"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="17.5" y1="10" x2="14.5" y2="22" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="3" y="3" width="26" height="26" rx="8" fill="#EBF8ED" stroke="#1F2430" strokeWidth="2" />
      <path
        d="M21.5 13 A6.5 6.5 0 1 0 22 18"
        stroke="#34A853"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon points="23,9 24,14.5 18.5,13.5" fill="#34A853" stroke="#1F2430" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Easy = Smile sticker, Medium = Thinking sticker, Hard = Fire/Skull hero sticker.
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
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle cx="14" cy="14" r="11" fill="#86EFAC" stroke="#1F2430" strokeWidth="2" />
        <circle cx="10.5" cy="12" r="1.5" fill="#1F2430" />
        <circle cx="17.5" cy="12" r="1.5" fill="#1F2430" />
        <path d="M9.5 16.5 Q14 20.5 18.5 16.5" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (difficulty === 'Medium') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <circle cx="14" cy="14" r="11" fill="#FDE047" stroke="#1F2430" strokeWidth="2" />
        <circle cx="10.5" cy="12" r="1.5" fill="#1F2430" />
        <path d="M15.5 11.5 H19.5" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
        <path d="M10 17.5 Q14 16.5 18 18" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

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
        d="M14 2.5 C16.5 6.5 21.5 8.5 22 14.5 C22.5 20.5 18.5 24.5 14 24.5 C9.5 24.5 5.5 20.5 6 14.5 C6.5 10.5 9 8.5 10 6.5 C10.5 9.5 12 10 12 10 C12 7 13 4.5 14 2.5 Z"
        fill="#EF4444"
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="16" r="1.6" fill="#FFFDF5" />
      <circle cx="16.5" cy="16" r="1.6" fill="#FFFDF5" />
      <path d="M11.5 20.2 H16.5" stroke="#FFFDF5" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Custom comic-ink sticker badges for Months 1..6 cards.
 */
export function MonthStickerIllustration({
  month,
  size = 34,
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
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="3"
        y="3"
        width="34"
        height="34"
        rx="11"
        fill="#FFFFFF"
        fillOpacity="0.92"
        stroke="#1F2430"
        strokeWidth="2.4"
      />
      {month === 1 && (
        <>
          <rect x="9" y="11" width="22" height="14" rx="3" fill="#FADADF" stroke="#1F2430" strokeWidth="2" />
          <path d="M13 17 L16 19 L13 21 M18 21 H23" stroke="#D7263D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 28 H32" stroke="#1F2430" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {month === 2 && (
        <>
          <polygon points="20,9 29,14 29,25 20,30 11,25 11,14" fill="#FDECB8" stroke="#1F2430" strokeWidth="2" />
          <path d="M11 14 L20 19 L29 14 M20 19 V30" stroke="#D97706" strokeWidth="2" />
        </>
      )}
      {month === 3 && (
        <>
          <circle cx="20" cy="20" r="9" fill="#D6E6FF" stroke="#1F2430" strokeWidth="2" />
          <circle cx="16.5" cy="17" r="2.2" fill="#2563EB" />
          <circle cx="24" cy="17" r="2.2" fill="#2563EB" />
          <circle cx="20" cy="24" r="2.2" fill="#2563EB" />
          <path d="M16.5 17 L24 17 L20 24 Z" stroke="#1F2430" strokeWidth="1.5" />
        </>
      )}
      {month === 4 && (
        <>
          <path d="M10 27 L16 20 L21 23 L29 12" stroke="#7C3AED" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="29" cy="12" r="3" fill="#F5B301" stroke="#1F2430" strokeWidth="1.8" />
          <path d="M9 29 H30" stroke="#1F2430" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {month === 5 && (
        <>
          <path
            d="M20 8 L23 16.5 L31.5 19.5 L23 22.5 L20 31 L17 22.5 L8.5 19.5 L17 16.5 Z"
            fill="#34A853"
            stroke="#1F2430"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="11" r="2.3" fill="#F5B301" stroke="#1F2430" strokeWidth="1.4" />
        </>
      )}
      {month === 6 && (
        <>
          <path
            d="M20 8 C25 12 27 18 25 26 H15 C13 18 15 12 20 8 Z"
            fill="#22B8CF"
            stroke="#1F2430"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="17" r="2.5" fill="#FFFFFF" stroke="#1F2430" strokeWidth="1.6" />
          <path d="M17 28 L20 32 L23 28" fill="#F59E0B" stroke="#1F2430" strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function ProjectStickerIllustration({
  size = 32,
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
      <rect x="3" y="3" width="30" height="30" rx="10" fill="#FFF7DE" stroke="#1F2430" strokeWidth="2.2" />
      <path
        d="M18 8 C23 12 24 18 22 24 H14 C12 18 13 12 18 8 Z"
        fill="#D7263D"
        stroke="#1F2430"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="16" r="2.2" fill="#FFFDF5" stroke="#1F2430" strokeWidth="1.4" />
      <path d="M15.5 25 L18 29 L20.5 25" fill="#F5B301" stroke="#1F2430" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
