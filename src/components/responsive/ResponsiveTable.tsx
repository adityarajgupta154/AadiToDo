// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-ZXDK3SO3FS
import { memo, type ReactNode } from 'react';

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

const DesktopTableRow = memo(function DesktopTableRow<T>({
  item,
  columns,
}: {
  item: T;
  columns: ResponsiveColumn<T>[];
}) {
  return (
    <tr
      style={{ contain: 'layout style' }}
      className="transition-colors hover:bg-poster-pink/40 dark:hover:bg-white/5"
    >
      {columns.map((col) => (
        <td
          key={col.key}
          className={`py-3 pr-3 align-top ${col.align === 'right' ? 'text-right' : 'text-left'}`}
        >
          {col.cell(item)}
        </td>
      ))}
    </tr>
  );
}) as <T>(props: { item: T; columns: ResponsiveColumn<T>[] }) => ReactNode;

const MobileStackedCard = memo(function MobileStackedCard<T>({
  item,
  columns,
  renderMobileCard,
  virtualize,
}: {
  item: T;
  columns: ResponsiveColumn<T>[];
  renderMobileCard?: (item: T) => ReactNode;
  virtualize: boolean;
}) {
  const rowCls = virtualize ? 'perf-virtual-row' : '';
  if (renderMobileCard) {
    return <div className={rowCls}>{renderMobileCard(item)}</div>;
  }
  return (
    <div
      className={`${rowCls} space-y-2 rounded-poster-sm border border-poster-border/70 bg-poster-pink/35 p-3.5 text-sm dark:border-white/10 dark:bg-white/5`}
    >
      {columns
        .filter((col) => !col.hideOnMobileCard)
        .map((col) => (
          <div key={col.key} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-ink-muted">{col.header}</span>
            <div className="font-semibold text-ink">{col.cell(item)}</div>
          </div>
        ))}
    </div>
  );
}) as <T>(props: {
  item: T;
  columns: ResponsiveColumn<T>[];
  renderMobileCard?: (item: T) => ReactNode;
  virtualize: boolean;
}) => ReactNode;

/**
 * Renders a semantic structured table on md+ viewports and stacked cards on < md mobile viewports,
 * eliminating horizontal table overflow and virtualising long lists (`> 40` rows) via `content-visibility: auto`.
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

  const virtualizeLongList = data.length > 40;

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
              <DesktopTableRow key={keyExtractor(item)} item={item} columns={columns} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {data.map((item) => (
          <MobileStackedCard
            key={keyExtractor(item)}
            item={item}
            columns={columns}
            renderMobileCard={renderMobileCard}
            virtualize={virtualizeLongList}
          />
        ))}
      </div>
    </div>
  );
}
