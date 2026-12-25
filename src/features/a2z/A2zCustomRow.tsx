import { memo, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  FolderInput,
  MoreHorizontal,
  Pencil,
  PlusCircle,
  RotateCcw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  A2Z_PLATFORM_BY_ID,
  extractHostnameDisplay,
  type A2zPlatformId,
} from '@/data/a2z/platforms';
import type {
  A2zCustomDifficulty,
  A2zCustomItem,
  A2zCustomStatus,
} from '@/data/a2z/types';
import { A2zActionMenuPortal } from './A2zActionMenuPortal';

export interface A2zCustomRowProps {
  item: A2zCustomItem;
  compact?: boolean;
  onToggleDone: (item: A2zCustomItem, nextDone: boolean) => void;
  onToggleBookmark: (item: A2zCustomItem) => void;
  onOpenNote: (item: A2zCustomItem) => void;
  onEdit: (item: A2zCustomItem) => void;
  onMove: (item: A2zCustomItem) => void;
  onLogDsa: (item: A2zCustomItem) => void;
  onSetStatus: (item: A2zCustomItem, status: A2zCustomStatus) => void;
  onDuplicate: (item: A2zCustomItem) => void;
  onDelete: (item: A2zCustomItem) => void;
}

const DIFF_STYLE: Record<A2zCustomDifficulty, string> = {
  Easy: 'border-[#15803D]/35 bg-[#DCFCE7] text-[#14532D] dark:border-emerald-400/40 dark:bg-emerald-950/80 dark:text-emerald-200',
  Medium:
    'border-[#B45309]/35 bg-[#FEF3C7] text-[#78350F] dark:border-amber-400/45 dark:bg-amber-950/80 dark:text-amber-200',
  Hard: 'border-[#9D174D]/35 bg-[#FCE7F3] text-[#831843] dark:border-pink-400/45 dark:bg-pink-950/80 dark:text-pink-200',
};

const STATUS_STYLE: Record<A2zCustomStatus, { label: string; cls: string }> = {
  solved: {
    label: 'Solved',
    cls: 'border-emerald-500/40 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-950/70 dark:text-emerald-200',
  },
  revisit: {
    label: 'Revisit',
    cls: 'border-amber-500/45 bg-amber-50 text-amber-800 dark:border-amber-400/45 dark:bg-amber-950/70 dark:text-amber-200',
  },
  stuck: {
    label: 'Stuck',
    cls: 'border-rose-500/45 bg-rose-50 text-rose-800 dark:border-rose-400/45 dark:bg-rose-950/70 dark:text-rose-200',
  },
  todo: {
    label: 'To-do',
    cls: 'border-slate-400/40 bg-slate-100 text-slate-700 dark:border-slate-500/40 dark:bg-slate-800/70 dark:text-slate-200',
  },
};

export const A2zCustomRow = memo(function A2zCustomRow({
  item,
  compact = false,
  onToggleDone,
  onToggleBookmark,
  onOpenNote,
  onEdit,
  onMove,
  onLogDsa,
  onSetStatus,
  onDuplicate,
  onDelete,
}: A2zCustomRowProps) {
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const menuOpen = menuAnchorEl !== null;
  const closeMenu = () => setMenuAnchorEl(null);

  const platformMeta =
    A2Z_PLATFORM_BY_ID[item.platform as A2zPlatformId] ?? A2Z_PLATFORM_BY_ID.other;
  const hostname = extractHostnameDisplay(item.url);
  const statusMeta = STATUS_STYLE[item.status] ?? STATUS_STYLE.todo;
  const hasNotesOrApproach = Boolean(
    (item.notes && item.notes.trim()) || (item.approach && item.approach.trim())
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && menuOpen) {
      e.preventDefault();
      e.stopPropagation();
      setMenuAnchorEl(null);
    }
  };

  return (
    <div
      role="listitem"
      tabIndex={0}
      data-a2z-row="true"
      data-a2z-custom-row="true"
      data-a2z-custom-id={item.id}
      onKeyDown={handleKeyDown}
      className={`a2z-row-item relative flex min-h-[52px] w-full flex-col gap-2 rounded-2xl border px-3 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-red/60 sm:flex-row sm:items-center sm:justify-between ${
        menuOpen ? 'z-30' : ''
      } ${compact ? 'py-1.5' : 'py-2.5'} ${
        item.done
          ? 'border-emerald-300/65 bg-emerald-50/40 dark:border-emerald-500/25 dark:bg-emerald-950/20'
          : 'border-purple-400/35 bg-purple-50/25 hover:border-purple-500/50 dark:border-purple-400/25 dark:bg-[#161930] dark:hover:border-purple-400/45'
      }`}
    >
      {/* Left: Checkbox + Title + Mine/Platform/Difficulty/Status badges */}
      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
        <label
          onClick={(e) => e.stopPropagation()}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl transition-transform active:scale-90 focus-within:ring-2 focus-within:ring-brand-red/60"
        >
          <input
            type="checkbox"
            checked={item.done}
            onChange={(e) => onToggleDone(item, e.target.checked)}
            aria-label={`Mark "${item.title}" as ${item.done ? 'incomplete' : 'done'}`}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`flex h-6 w-6 items-center justify-center rounded-[8px] border-2 transition-transform duration-150 ${
              item.done
                ? 'border-[#1F2430] bg-emerald-500 text-white shadow-[0_2px_0_0_#14532D] dark:border-emerald-300'
                : 'border-[#1F2430]/75 bg-white shadow-[0_2px_0_0_rgba(31,36,48,0.22)] hover:border-brand-red dark:border-white/30 dark:bg-[#171F36]'
            }`}
          >
            {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
        </label>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              data-testid={`a2z-mine-badge-${item.id}`}
              className="inline-flex shrink-0 items-center rounded-full border border-[#1F2430]/35 bg-[#EDE9FE] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#5B21B6] shadow-[0_1px_0_0_rgba(0,0,0,0.12)] dark:border-purple-400/50 dark:bg-purple-950/80 dark:text-purple-200"
            >
              Mine
            </span>

            <span
              className={`line-clamp-2 text-sm font-bold leading-snug sm:line-clamp-none ${
                item.done ? 'text-ink-muted line-through opacity-80' : 'text-ink'
              }`}
            >
              {item.title}
            </span>

            <span
              title={hostname ? `${platformMeta.label} (${hostname})` : platformMeta.label}
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${platformMeta.badgeClass}`}
            >
              {platformMeta.shortLabel}
            </span>

            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${DIFF_STYLE[item.level]}`}
            >
              {item.level}
            </span>

            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${statusMeta.cls}`}
            >
              {statusMeta.label}
            </span>

            {item.solvedOn && (
              <span className="inline-flex shrink-0 items-center text-[11px] font-semibold tabular-nums text-ink-muted">
                {item.solvedOn}
              </span>
            )}

            {item.loggedQuestionId && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-sky-400/40 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                DSA Linked
              </span>
            )}
          </div>

          {!compact && (item.tags.length > 0 || hostname) && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
              {hostname && item.platform === 'other' && (
                <span className="font-semibold text-ink/75">{hostname}</span>
              )}
              {item.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-black/[0.04] px-1.5 py-0.5 font-semibold dark:bg-white/[0.06]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: 44x44 icon buttons */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 pl-1 sm:pl-0">
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title={`Open on ${platformMeta.label}${hostname ? ` (${hostname})` : ''}`}
            aria-label={`Open ${item.title} on ${platformMeta.label}`}
            data-testid={`a2z-custom-link-${item.id}`}
            className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${platformMeta.badgeClass}`}
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(item);
          }}
          aria-pressed={item.bookmarked}
          aria-label={item.bookmarked ? `Remove bookmark on ${item.title}` : `Bookmark ${item.title}`}
          title={item.bookmarked ? 'Bookmarked' : 'Bookmark'}
          className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
            item.bookmarked
              ? 'border-amber-500 bg-brand-gold/25 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200'
              : 'border-[#1F2430]/15 bg-white text-ink-muted hover:bg-black/5 hover:text-ink dark:border-white/15 dark:bg-[#182036]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${item.bookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenNote(item);
          }}
          aria-label={`View or edit approach and notes for ${item.title}`}
          title="Approach & notes"
          className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
            hasNotesOrApproach
              ? 'border-sky-500 bg-sky-100 text-sky-900 dark:border-sky-400/60 dark:bg-sky-950/60 dark:text-sky-200'
              : 'border-[#1F2430]/15 bg-white text-ink-muted hover:bg-black/5 hover:text-ink dark:border-white/15 dark:bg-[#182036]'
          }`}
        >
          <StickyNote className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const target = e.currentTarget;
              setMenuAnchorEl((prev) => (prev ? null : target));
            }}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`More actions for ${item.title}`}
            data-testid={`a2z-custom-more-${item.id}`}
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-[#1F2430]/15 bg-white text-ink-muted hover:bg-black/5 hover:text-ink dark:border-white/15 dark:bg-[#182036]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>

          <A2zActionMenuPortal
            open={menuOpen}
            anchorEl={menuAnchorEl}
            onClose={closeMenu}
            ariaLabel={`Actions for ${item.title}`}
          >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onEdit(item);
                  }}
                  data-testid={`a2z-custom-edit-${item.id}`}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Pencil className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                  Edit problem
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onMove(item);
                  }}
                  data-testid={`a2z-custom-move-${item.id}`}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <FolderInput className="h-4 w-4 text-purple-600 dark:text-purple-300" />
                  Move to another topic
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onLogDsa(item);
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <PlusCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                  {item.loggedQuestionId ? 'Sync with DSA tracker' : 'Log in DSA tracker'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onSetStatus(item, 'revisit');
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <RotateCcw className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  Mark Revisit
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onSetStatus(item, 'stuck');
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-300" />
                  Mark Stuck
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onDuplicate(item);
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Copy className="h-4 w-4 text-ink-muted" />
                  Duplicate
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onDelete(item);
                  }}
                  data-testid={`a2z-custom-delete-${item.id}`}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
          </A2zActionMenuPortal>
        </div>
      </div>
    </div>
  );
});
