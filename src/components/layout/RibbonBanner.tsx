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
      <div className="toy-card-sticker toy-gloss-top relative inline-flex max-w-full items-center gap-2 rounded-2xl bg-ribbon-red px-4 py-2 text-white sm:gap-2.5 sm:rounded-full sm:px-7 sm:py-2.5">
        <span
          className="pointer-events-none absolute -left-1.5 top-1/2 h-3.5 w-2.5 -translate-y-1/2 -skew-x-12 rounded-l-sm bg-brand-red-deep sm:-left-2 sm:h-5 sm:w-4"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -right-1.5 top-1/2 h-3.5 w-2.5 -translate-y-1/2 skew-x-12 rounded-r-sm bg-brand-red-deep sm:-right-2 sm:h-5 sm:w-4"
          aria-hidden="true"
        />
        <EmblemA size={24} variant="on-red" className="shrink-0 sm:h-7 sm:w-7" />
        <h2 className="text-center font-display text-xs font-extrabold leading-snug tracking-tight sm:text-sm md:text-base">
          {title}
        </h2>
      </div>
    </div>
  );
}
