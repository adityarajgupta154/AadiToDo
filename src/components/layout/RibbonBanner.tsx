// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-4WW2CHMU3Z
import { EmblemA } from './EmblemA';

export interface RibbonBannerProps {
  title?: string;
  className?: string;
}

export function RibbonBanner({
  title = '6 Months Roadmap (24 Weeks) – Step by Step Plan',
  className = '',
}: RibbonBannerProps) {
  return (
    <div className={`flex justify-center px-1 ${className}`}>
      <div className="relative inline-flex max-w-full items-center gap-2 rounded-full border-[1.25px] border-nb-ink/85 bg-nb-red px-4 py-2 text-white notebook-shadow sm:gap-2.5 sm:px-7 sm:py-2.5">
        <EmblemA size={24} variant="on-red" className="shrink-0 sm:h-7 sm:w-7" />
        <h2 className="text-center font-heading text-xs font-bold leading-snug tracking-tight sm:text-sm md:text-base">
          {title}
        </h2>
      </div>
    </div>
  );
}
