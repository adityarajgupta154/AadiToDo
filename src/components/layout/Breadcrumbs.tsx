// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AORGV76T7B
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({
  items,
  rightSlot,
  className = '',
}: {
  items: BreadcrumbItem[];
  rightSlot?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-4 flex flex-wrap items-center justify-between gap-3 ${className}`}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink-muted"
      >
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center rounded-md px-1 hover:text-brand-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50 sm:min-h-[28px]"
        >
          Dashboard
        </Link>
        {items.map((item, idx) => (
          <Fragment key={`${item.label}-${idx}`}>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
            {item.to ? (
              <Link
                to={item.to}
                className="inline-flex min-h-[44px] items-center rounded-md px-1 hover:text-brand-red-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50 sm:min-h-[28px]"
              >
                {item.label}
              </Link>
            ) : (
              <span className="inline-flex min-h-[28px] items-center px-1 font-bold text-ink">
                {item.label}
              </span>
            )}
          </Fragment>
        ))}
      </nav>
      {rightSlot}
    </div>
  );
}
