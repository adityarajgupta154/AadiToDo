// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-MGBCPJRTFU
interface EmblemAProps {
  size?: number;
  variant?: 'on-red' | 'on-light';
  className?: string;
}

export function EmblemA({ size = 28, variant = 'on-light', className = '' }: EmblemAProps) {
  const isLight = variant === 'on-light';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`shrink-0 ${isLight ? 'text-[#D94A4A] dark:text-[#F2EEE4]' : 'text-white'} ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="18"
        cy="18"
        r="16"
        className={isLight ? 'fill-[#FAE0E4] dark:fill-white/10' : 'fill-white/15'}
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M18 7.5L10.5 27H14.5L16.2 22.2H21.8L23.5 27H27.5L18 7.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M13 19.5H24.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
