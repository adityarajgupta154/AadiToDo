import type { ReactNode } from 'react';

export interface ResponsiveColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  cell: (item: T) => ReactNode;
  hideOnMobileCard?: boolean;
}

export interface ResponsiveTableProps<T> {
  data: T[];
  columns: ResponsiveColumn<T>[];
  keyExtractor: (item: T) => string;
  renderMobileCard?: (item: T) => ReactNode;
  emptyState?: ReactNode;
  className?: string;
}

/**
 * Renders a semantic structured table on md+ viewports and stacked cards on < md mobile viewports,
 * eliminating horizontal table overflow on narrow screens.
 */
export function ResponsiveTable<T>({
  data,
  columns,
  keyExtractor,
  renderMobileCard,
  emptyState,
  className = '',
}: ResponsiveTableProps<T>) {
  if (data.length === 0) {
    return emptyState ? <>{emptyState}</> : null;
  }

  return (
    <div className={className}>
      {/* Desktop Table (md+) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-xs font-bold uppercase tracking-wider text-ink-muted dark:border-white/10">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-2.5 pr-3 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/10">
            {data.map((item) => (
              <tr
                key={keyExtractor(item)}
                className="transition-colors hover:bg-poster-pink/40 dark:hover:bg-white/5"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`py-3 pr-3 align-top ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.cell(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {data.map((item) => {
          const key = keyExtractor(item);
          if (renderMobileCard) {
            return <div key={key}>{renderMobileCard(item)}</div>;
          }
          return (
            <div
              key={key}
              className="space-y-2 rounded-poster-sm border border-poster-border/70 bg-poster-pink/35 p-3.5 text-sm dark:border-white/10 dark:bg-white/5"
            >
              {columns
                .filter((col) => !col.hideOnMobileCard)
                .map((col) => (
                  <div
                    key={col.key}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-bold uppercase tracking-wider text-ink-muted">
                      {col.header}
                    </span>
                    <div className="font-semibold text-ink">{col.cell(item)}</div>
                  </div>
                ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
