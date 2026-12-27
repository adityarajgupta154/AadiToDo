// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZAKCFZDWK5
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

export interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  maxWidth?: 'lg' | 'xl' | '2xl' | 'poster';
}

const MAX_WIDTH_MAP: Record<NonNullable<PageContainerProps['maxWidth']>, string> = {
  lg: 'max-w-5xl',
  xl: 'max-w-6xl',
  '2xl': 'max-w-[1280px]',
  poster: 'max-w-[1280px]',
};

/**
 * Standard centered responsive page container: px-4 on mobile, px-6 md, px-8 lg, max-width 1280px.
 */
export function PageContainer({
  children,
  maxWidth = 'poster',
  className = '',
  ...props
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full px-4 md:px-6 lg:px-8 ${MAX_WIDTH_MAP[maxWidth]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  spacing?: 'compact' | 'normal' | 'relaxed';
  children: ReactNode;
}

const SECTION_SPACING_MAP: Record<NonNullable<SectionProps['spacing']>, string> = {
  compact: 'py-4 sm:py-6',
  normal: 'py-6 sm:py-8 lg:py-10',
  relaxed: 'py-8 sm:py-12 lg:py-16',
};

/**
 * Semantic section wrapper with fluid vertical rhythm and optional responsive header bar.
 */
export function Section({
  title,
  subtitle,
  action,
  spacing = 'normal',
  className = '',
  children,
  ...props
}: SectionProps) {
  return (
    <section className={`${SECTION_SPACING_MAP[spacing]} ${className}`} {...props}>
      {(title || subtitle || action) && (
        <div className="mb-4 flex flex-col gap-2 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h2 className="fluid-h2 font-display font-extrabold tracking-tight text-ink">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export interface ResponsiveGridProps extends HTMLAttributes<HTMLDivElement> {
  cols?: 2 | 3 | 4;
  gap?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const GRID_COLS_MAP: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
};

const GRID_GAP_MAP: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'gap-3',
  md: 'gap-4 sm:gap-5',
  lg: 'gap-5 sm:gap-6',
};

/**
 * Progressive multi-column responsive grid (1 col mobile -> 2 -> 3 -> 4).
 */
export function ResponsiveGrid({
  cols = 4,
  gap = 'md',
  className = '',
  children,
  ...props
}: ResponsiveGridProps) {
  return (
    <div
      className={`grid ${GRID_COLS_MAP[cols]} ${GRID_GAP_MAP[gap]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'responsive' | 'vertical' | 'horizontal';
  gap?: 'xs' | 'sm' | 'md' | 'lg';
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  wrap?: boolean;
  children: ReactNode;
}

const STACK_DIR_MAP = {
  responsive: 'flex-col sm:flex-row',
  vertical: 'flex-col',
  horizontal: 'flex-row',
};

const STACK_GAP_MAP = {
  xs: 'gap-1.5',
  sm: 'gap-2.5 sm:gap-3',
  md: 'gap-3.5 sm:gap-4',
  lg: 'gap-5 sm:gap-6',
};

const STACK_ALIGN_MAP = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const STACK_JUSTIFY_MAP = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
};

/**
 * Responsive flex stack helper (defaults to column on mobile, row from sm+).
 */
export function Stack({
  direction = 'responsive',
  gap = 'md',
  align = 'stretch',
  justify = 'start',
  wrap = false,
  className = '',
  children,
  ...props
}: StackProps) {
  return (
    <div
      className={`flex ${STACK_DIR_MAP[direction]} ${STACK_GAP_MAP[gap]} ${STACK_ALIGN_MAP[align]} ${STACK_JUSTIFY_MAP[justify]} ${
        wrap ? 'flex-wrap' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface ScrollRowProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  ariaLabel?: string;
}

/**
 * Horizontal snap-scroll container with automatic soft left/right edge fade indicators.
 */
export function ScrollRow({
  children,
  ariaLabel = 'Horizontally scrollable items',
  className = '',
  ...props
}: ScrollRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const syncFade = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 6);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  }, []);

  useEffect(() => {
    syncFade();
    const el = scrollerRef.current;
    if (!el) return;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncFade) : null;
    ro?.observe(el);
    window.addEventListener('resize', syncFade, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', syncFade);
    };
  }, [syncFade, children]);

  return (
    <div className="relative" {...props}>
      <div
        ref={scrollerRef}
        role="region"
        aria-label={ariaLabel}
        onScroll={syncFade}
        className={`no-scrollbar flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-2 ${className}`}
      >
        {children}
      </div>

      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#FFF5F5] to-transparent dark:from-[#0e1118]"
        />
      )}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-9 bg-gradient-to-l from-[#FFF5F5] to-transparent dark:from-[#0e1118]"
        />
      )}
    </div>
  );
}

export interface TouchTargetProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  asChild?: boolean;
}

/**
 * Guarantees a minimum 44x44px hit target area for mobile accessibility.
 */
export function TouchTarget({
  asChild = false,
  className = '',
  children,
  type = 'button',
  ...props
}: TouchTargetProps) {
  if (asChild) {
    return (
      <span
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center ${className}`}
      >
        {children}
      </span>
    );
  }

  return (
    <button
      type={type}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
