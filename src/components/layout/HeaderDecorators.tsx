// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QSA7VLJQYD
import type { ReactNode } from 'react';

export function PosterBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-poster-bg"
      aria-hidden="true"
    >
      {/* Top halftone comic corner strip (kept light so foreground typography maintains high contrast) */}
      <div
        className="comic-halftone-red absolute inset-x-0 top-0 h-56 opacity-45"
        style={{
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, transparent 100%)',
        }}
      />

      {/* Top-left soft red diagonal streaks + floating comic shapes */}
      <div className="absolute -left-24 -top-12 h-64 w-80 -rotate-[28deg] bg-gradient-to-r from-brand-red/15 via-brand-red/5 to-transparent" />
      <div className="absolute -left-16 top-16 h-10 w-64 -rotate-[28deg] bg-gradient-to-r from-brand-red/20 to-transparent" />
      <div className="absolute left-6 top-28 hidden h-5 w-5 rotate-12 rounded-md border-2 border-brand-gold/40 bg-brand-gold/10 sm:block" />
      <div className="absolute left-16 top-44 hidden h-3 w-3 rounded-full bg-brand-red/25 md:block" />

      {/* Comic starburst decor (left & mid-right) */}
      <svg
        viewBox="0 0 64 64"
        className="absolute left-8 top-64 hidden h-12 w-12 text-brand-gold opacity-25 lg:block"
        fill="none"
      >
        <path
          d="M32 4 L38 22 L58 20 L42 33 L50 52 L32 41 L14 52 L22 33 L6 20 L26 22 Z"
          fill="currentColor"
          stroke="#1F2430"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Top-right soft red diagonal streaks + comic accents */}
      <div className="absolute -right-20 -top-10 h-72 w-96 rotate-[24deg] bg-gradient-to-l from-brand-red/15 via-brand-red/5 to-transparent" />
      <div className="absolute right-0 top-24 h-8 w-72 -rotate-[24deg] bg-gradient-to-l from-brand-red/18 to-transparent" />
      <div className="comic-halftone absolute right-10 top-12 hidden h-28 w-28 rounded-full opacity-35 md:block" />
      <div className="comic-halftone absolute bottom-20 left-8 hidden h-24 w-24 rounded-full opacity-25 lg:block" />

      <svg
        viewBox="0 0 260 280"
        className="absolute right-0 top-6 hidden h-64 w-64 text-brand-red opacity-[0.07] md:block lg:h-72 lg:w-72"
        fill="none"
      >
        <path
          d="M145 24L198 44L214 102L192 178L148 214L104 178L82 102L98 44L145 24Z"
          fill="currentColor"
        />
        <path
          d="M108 106L134 114L130 124L104 116L108 106ZM188 106L162 114L166 124L192 116L188 106Z"
          fill="#FFFFFF"
        />
        <path
          d="M90 198L148 228L206 198L234 268H62L90 198Z"
          fill="currentColor"
          opacity="0.7"
        />
      </svg>

      {/* Bottom-left & bottom-right soft corner streaks */}
      <div className="absolute -bottom-14 -left-20 h-52 w-80 -rotate-[25deg] bg-gradient-to-r from-brand-red/12 to-transparent" />
      <div className="absolute -bottom-12 -right-16 h-56 w-80 -rotate-[22deg] bg-gradient-to-l from-brand-red/15 to-transparent" />
    </div>
  );
}

interface TitleEyebrowProps {
  children: ReactNode;
  className?: string;
}

export function TitleEyebrow({ children, className = '' }: TitleEyebrowProps) {
  return (
    <div className={`inline-flex max-w-full items-center gap-1.5 sm:gap-2.5 ${className}`}>
      <span className="hidden items-center xs:inline-flex" aria-hidden="true">
        <span className="h-[1.5px] w-4 bg-brand-red/50 sm:w-16" />
        <span className="ml-1 h-1.5 w-1.5 rotate-45 bg-brand-red sm:ml-1.5" />
      </span>
      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink sm:text-xs sm:tracking-[0.16em]">
        {children}
      </span>
      <span className="hidden items-center xs:inline-flex" aria-hidden="true">
        <span className="mr-1 h-1.5 w-1.5 rotate-45 bg-brand-red sm:mr-1.5" />
        <span className="h-[1.5px] w-4 bg-brand-red/50 sm:w-16" />
      </span>
    </div>
  );
}

interface TaglineMarksProps {
  children: ReactNode;
  className?: string;
}

export function TaglineMarks({ children, className = '' }: TaglineMarksProps) {
  return (
    <div className={`inline-flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-3 ${className}`}>
      <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
      </span>
      <span className="text-center font-display text-sm font-bold italic leading-snug text-ink sm:text-base">
        {children}
      </span>
      <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
        <span className="h-3.5 w-[2.5px] rotate-[22deg] rounded-full bg-brand-red/85" />
      </span>
    </div>
  );
}

interface HeroQuoteProps {
  lines?: string[];
  className?: string;
}

export function HeroQuote({
  lines = ['Dream Big...', 'Build Better...', 'Achieve More...'],
  className = '',
}: HeroQuoteProps) {
  return (
    <div
      className={`text-center font-script text-lg font-bold leading-tight text-ink sm:text-2xl md:-rotate-6 md:text-left ${className}`}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-2 md:block">
        {lines.map((line) => (
          <span key={line} className="inline-block md:block">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}
