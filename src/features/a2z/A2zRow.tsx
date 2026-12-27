// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-UUXFDHVGE5
import { memo, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Link2,
  Lock,
  MoreHorizontal,
  PlusCircle,
  RotateCcw,
  Search,
  StickyNote,
} from 'lucide-react';
import { resolveA2zItemLinks } from '@/data/a2z/links';
import type {
  A2zDifficultyLevel,
  A2zItem,
  A2zLinkOverride,
  A2zProgressItemEntry,
} from '@/data/a2z/types';
import { useA2zStore } from './a2zProgressStore';
import { A2zActionMenuPortal } from './A2zActionMenuPortal';
import type { LeetCodeQuestionDoc } from '@/types';

function TufLogoSvg({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor" fillOpacity="0.14" />
      <path
        d="M5.5 8.5H11.5M8.5 8.5V16M13 8.5V13.2C13 14.8 14.1 16 15.8 16C17.4 16 18.5 14.8 18.5 13.2V8.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LeetCodeLogoSvg({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M13.5 4.5L7.5 10.5C5.9 12.1 5.9 14.7 7.5 16.3C9.1 17.9 11.7 17.9 13.3 16.3L16 13.6"
        stroke="#FFA116"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M11.5 13.5H19"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M14.5 7.5L17.2 4.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export interface A2zRowProps {
  item: A2zItem;
  progress?: A2zProgressItemEntry;
  linkOverride?: A2zLinkOverride;
  matchedQuestion?: LeetCodeQuestionDoc | null;
  compact?: boolean;
  isLastOpened?: boolean;
  onToggleDone: (item: A2zItem, nextDone: boolean) => void;
  onToggleBookmark: (item: A2zItem) => void;
  onOpenNote: (item: A2zItem) => void;
  onOpenEditLinks: (item: A2zItem) => void;
  onOpenExtraLinks?: (item: A2zItem) => void;
  onLogDsa: (item: A2zItem, statusOverride?: 'Solved' | 'Stuck') => void;
  onQuickSyncFromTracker?: (item: A2zItem, question: LeetCodeQuestionDoc) => void;
  onResetItem: (item: A2zItem) => void;
  onOpenLink?: (item: A2zItem) => void;
}

const LEVEL_STYLES: Record<A2zDifficultyLevel, string> = {
  Basic: 'border-nb-sage bg-[var(--tint-sage)] text-[#1D4E2B] dark:text-[#BBF7D0]',
  Core: 'border-nb-yellow bg-[var(--tint-yellow)] text-[#6B4A00] dark:text-[#FDE68A]',
  Pro: 'border-nb-rose bg-[var(--tint-rose)] text-[#8A2222] dark:text-[#FCA5A5]',
};

export const A2zRow = memo(function A2zRow({
  item,
  progress: propProgress,
  linkOverride: propLinkOverride,
  matchedQuestion = null,
  compact = false,
  isLastOpened: propIsLastOpened,
  onToggleDone,
  onToggleBookmark,
  onOpenNote,
  onOpenEditLinks,
  onOpenExtraLinks,
  onLogDsa,
  onQuickSyncFromTracker,
  onResetItem,
  onOpenLink,
}: A2zRowProps) {
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
  const menuOpen = menuAnchorEl !== null;
  const closeMenu = () => setMenuAnchorEl(null);
  const [swipeDelta, setSwipeDelta] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const storeProgress = useA2zStore(
    (s) => s.progressBySection[item.sectionId]?.items?.[item.id]
  );
  const storeOverride = useA2zStore((s) => s.settings?.linkOverrides?.[item.id]);
  const extraLinksCount = useA2zStore((s) => s.settings?.extraLinks?.[item.id]?.length ?? 0);
  const storeIsLastOpened = useA2zStore((s) => s.settings?.lastOpenedItemId === item.id);

  const progress = propProgress ?? storeProgress;
  const linkOverride = propLinkOverride ?? storeOverride;
  const isLastOpened = propIsLastOpened ?? storeIsLastOpened;

  const isDone = Boolean(progress?.done);
  const isBookmarked = Boolean(progress?.bookmarked);
  const hasNote = Boolean(progress?.note && progress.note.trim().length > 0);
  const isCustom = Boolean(linkOverride?.leetcode || linkOverride?.tuf);
  const resolved = resolveA2zItemLinks(item, linkOverride);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && menuOpen) {
      e.preventDefault();
      e.stopPropagation();
      setMenuAnchorEl(null);
      return;
    }
    const target = e.target as HTMLElement;
    if (
      target !== e.currentTarget &&
      ['INPUT', 'TEXTAREA', 'BUTTON', 'A', 'SELECT'].includes(target.tagName)
    ) {
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      onToggleDone(item, !isDone);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const rows = Array.from(
        document.querySelectorAll<HTMLElement>('[data-a2z-row="true"]')
      );
      const idx = rows.indexOf(e.currentTarget);
      if (idx === -1) return;
      const next = e.key === 'ArrowDown' ? rows[idx + 1] : rows[idx - 1];
      next?.focus();
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = Math.abs(touch.clientY - touchStartRef.current.y);
    if (dy > 28) {
      touchStartRef.current = null;
      setSwipeDelta(0);
      return;
    }
    if (dx > 12) {
      setSwipeDelta(Math.min(72, dx));
    }
  };

  const handleTouchEnd = () => {
    if (touchStartRef.current && swipeDelta >= 64 && !isDone) {
      onToggleDone(item, true);
    }
    touchStartRef.current = null;
    setSwipeDelta(0);
  };

  return (
    <div
      role="listitem"
      tabIndex={0}
      data-a2z-row="true"
      data-a2z-item-id={item.id}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={swipeDelta > 0 ? { transform: `translateX(${swipeDelta}px)` } : undefined}
      className={`a2z-row-item relative flex min-h-[52px] w-full flex-col gap-2 rounded-2xl border px-3 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-red/60 sm:flex-row sm:items-center sm:justify-between ${
        menuOpen ? 'z-30' : ''
      } ${
        compact ? 'py-1.5' : 'py-2.5'
      } ${
        isDone
          ? 'border-emerald-300/60 bg-emerald-50/45 dark:border-emerald-500/25 dark:bg-emerald-950/20'
          : isLastOpened
            ? 'border-brand-red/50 bg-month-1-tint/35 dark:border-amber-400/55 dark:bg-[#1B233D]'
            : 'border-[#1F2430]/12 bg-white hover:border-[#1F2430]/28 dark:border-white/10 dark:bg-[#111728] dark:hover:border-white/25'
      }`}
    >
      {/* Left side: Checkbox + Title + Level/Kind Stickers */}
      <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
        <label
          onClick={(e) => e.stopPropagation()}
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl transition-transform active:scale-90 focus-within:ring-2 focus-within:ring-brand-red/60"
        >
          <input
            type="checkbox"
            checked={isDone}
            onChange={(e) => onToggleDone(item, e.target.checked)}
            aria-label={`Mark "${item.title}" as ${isDone ? 'incomplete' : 'done'}`}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`flex h-6 w-6 items-center justify-center rounded-[8px] border-2 transition-transform duration-150 peer-checked:scale-105 ${
              isDone
                ? 'border-[#1F2430] bg-emerald-500 text-white shadow-[0_2px_0_0_#14532D] dark:border-emerald-300 dark:bg-emerald-500'
                : 'border-[#1F2430]/75 bg-white shadow-[0_2px_0_0_rgba(31,36,48,0.22)] hover:border-brand-red dark:border-white/30 dark:bg-[#171F36]'
            }`}
          >
            {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
        </label>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.kind === 'theory' && (
              <span
                title="Theory lesson (optional)"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-indigo-400/40 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200"
              >
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                Theory
              </span>
            )}

            <span
              className={`line-clamp-2 text-sm font-bold leading-snug transition-opacity sm:line-clamp-none ${
                isDone ? 'text-ink-muted line-through opacity-75' : 'text-ink'
              }`}
            >
              {item.title}
            </span>

            {item.level && (
              <span
                className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shadow-[0_1px_0_0_rgba(0,0,0,0.12)] ${LEVEL_STYLES[item.level]}`}
              >
                {item.level}
              </span>
            )}

            {isCustom && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-purple-400/45 bg-purple-100 px-2 py-0.5 text-[10px] font-extrabold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                Custom
              </span>
            )}

            {resolved.leetcode.isPaidOnly && (
              <span
                title="LeetCode Premium problem"
                className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-amber-500/45 bg-amber-50 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-950/70 dark:text-amber-200"
              >
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                Pro LC
              </span>
            )}

            {matchedQuestion?.status === 'Solved' && !isDone && (
              <button
                type="button"
                onClick={() => onQuickSyncFromTracker?.(item, matchedQuestion)}
                data-testid={`a2z-reverse-sync-${item.id}`}
                title="Already Solved in DSA Tracker — tap to mark done here"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/70 dark:text-emerald-200"
              >
                Solved in DSA · Sync
              </button>
            )}

            {matchedQuestion?.status === 'Stuck' && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-rose-400/50 bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                Stuck (Revisit)
              </span>
            )}

            {matchedQuestion && isDone && (
              <span
                title="Linked in DSA Tracker"
                className="inline-flex shrink-0 items-center rounded-full border border-sky-400/40 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
              >
                DSA Linked
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right side (wraps neatly below title on narrow mobile): 44x44 icon buttons */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 pl-1 sm:pl-0">
        {/* Icon 1: takeUforward (exact problem page or clearly dimmed sheet fallback) */}
        <a
          href={resolved.tuf.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.stopPropagation();
            onOpenLink?.(item);
          }}
          title={resolved.tuf.label}
          aria-label={resolved.tuf.label}
          data-testid={`a2z-tuf-link-${item.id}`}
          data-tuf-mode={resolved.tuf.mode}
          className={`group/icon relative inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
            resolved.tuf.isExactProblem
              ? 'border-[#EE4B2B]/40 bg-[#FFF5F2] text-[#D9381E] hover:border-[#D9381E] hover:bg-[#FFE6E0] dark:border-rose-400/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/65'
              : 'border-dashed border-[#1F2430]/20 bg-black/[0.02] text-ink-muted opacity-75 hover:opacity-100 hover:border-brand-red/50 dark:border-white/20 dark:bg-white/[0.03]'
          }`}
        >
          <TufLogoSvg className="h-5 w-5" />
          <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1F2430] px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 shadow-sm transition-opacity sm:block sm:group-hover/icon:opacity-100 sm:group-focus-visible/icon:opacity-100">
            {resolved.tuf.isExactProblem ? 'takeUforward' : 'Sheet'}
          </span>
        </a>

        {/* Icon 2: LeetCode ONLY when verified or custom override */}
        {resolved.leetcode.showLeetCodeIcon && (
          <a
            href={resolved.leetcode.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLink?.(item);
            }}
            title={resolved.leetcode.label}
            aria-label={resolved.leetcode.label}
            data-testid={`a2z-lc-link-${item.id}`}
            data-lc-mode={resolved.leetcode.mode}
            className="group/icon relative inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-amber-500/40 bg-amber-50/75 text-ink hover:border-amber-500 hover:bg-amber-100 dark:border-amber-400/40 dark:bg-amber-950/40 dark:text-amber-100 dark:hover:bg-amber-950/65"
          >
            <LeetCodeLogoSvg className="h-5 w-5" />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1F2430] px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 shadow-sm transition-opacity sm:block sm:group-hover/icon:opacity-100 sm:group-focus-visible/icon:opacity-100">
              LeetCode
            </span>
          </a>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(item);
          }}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? `Remove bookmark on ${item.title}` : `Bookmark ${item.title}`}
          title={isBookmarked ? 'Bookmarked for revisit' : 'Bookmark'}
          data-testid={`a2z-bookmark-${item.id}`}
          className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
            isBookmarked
              ? 'border-amber-500 bg-brand-gold/25 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200'
              : 'border-[#1F2430]/15 bg-white text-ink-muted hover:bg-black/5 hover:text-ink dark:border-white/15 dark:bg-[#182036]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenNote(item);
          }}
          aria-label={hasNote ? `Edit note for ${item.title}` : `Add note for ${item.title}`}
          title={hasNote ? 'View / edit note' : 'Add note'}
          data-testid={`a2z-note-${item.id}`}
          className={`inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
            hasNote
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
            data-testid={`a2z-more-${item.id}`}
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
                    onOpenEditLinks(item);
                  }}
                  data-testid={`a2z-menu-edit-links-${item.id}`}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Link2 className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                  Edit links
                </button>
                {onOpenExtraLinks && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuAnchorEl(null);
                      onOpenExtraLinks(item);
                    }}
                    data-testid={`a2z-menu-extra-links-${item.id}`}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <PlusCircle className="h-4 w-4 text-purple-600 dark:text-purple-300" />
                    Add my solution link{extraLinksCount > 0 ? ` (${extraLinksCount})` : ''}
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onLogDsa(item, 'Solved');
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <PlusCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
                  Log in DSA tracker
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onLogDsa(item, 'Stuck');
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                  Mark as Stuck
                </button>
                {resolved.leetcode.mode === 'search' && (
                  <a
                    href={resolved.leetcode.searchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    data-testid={`a2z-menu-lc-search-${item.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuAnchorEl(null);
                      onOpenLink?.(item);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Search className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                    Search on LeetCode (may not match exactly)
                  </a>
                )}
                {resolved.tuf.mode === 'sheet-fallback' && (
                  <a
                    href={resolved.tuf.fallbackSearchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuAnchorEl(null);
                      onOpenLink?.(item);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Search className="h-4 w-4 text-brand-red" />
                    Find on takeUforward
                  </a>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAnchorEl(null);
                    onResetItem(item);
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset item progress
                </button>
          </A2zActionMenuPortal>
        </div>
      </div>
    </div>
  );
});
