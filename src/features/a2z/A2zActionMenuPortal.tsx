// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-V3KUAQKYUZ
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface A2zActionMenuPortalProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  ariaLabel?: string;
  children: ReactNode;
}

const MENU_WIDTH = 228;
const VIEWPORT_PAD = 10;

/**
 * Renders A2Z row `"..."` action menus in a document.body portal with smart flip/clamp
 * positioning so parent `overflow-hidden` cards, `content-visibility: auto`, or sibling
 * banners (like the Contest card) can NEVER clip the menu.
 */
export function A2zActionMenuPortal({
  open,
  anchorEl,
  onClose,
  ariaLabel,
  children,
}: A2zActionMenuPortalProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: -9999,
    left: -9999,
    ready: false,
  });

  useLayoutEffect(() => {
    if (!open || !anchorEl) return;

    const place = () => {
      const rect = anchorEl.getBoundingClientRect();
      const menuHeight = menuRef.current?.offsetHeight ?? 280;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const spaceBelow = vh - rect.bottom - VIEWPORT_PAD;
      const spaceAbove = rect.top - VIEWPORT_PAD;

      let top: number;
      if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
        top = Math.min(vh - menuHeight - VIEWPORT_PAD, rect.bottom + 6);
      } else {
        top = Math.max(VIEWPORT_PAD, rect.top - menuHeight - 6);
      }
      top = Math.max(VIEWPORT_PAD, top);

      let left = rect.right - MENU_WIDTH;
      left = Math.max(VIEWPORT_PAD, Math.min(left, vw - MENU_WIDTH - VIEWPORT_PAD));

      setCoords({ top, left, ready: true });
    };

    place();
    // Re-measure one frame later in case fonts/layout finish settling
    const raf = window.requestAnimationFrame(place);
    return () => window.cancelAnimationFrame(raf);
  }, [anchorEl, open]);

  useEffect(() => {
    if (!open || !anchorEl) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        anchorEl?.focus();
      }
    };

    const repositionOrClose = () => {
      const rect = anchorEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      if (rect.bottom < 0 || rect.top > vh) {
        onClose();
        return;
      }
      const menuHeight = menuRef.current?.offsetHeight ?? 280;
      const spaceBelow = vh - rect.bottom - VIEWPORT_PAD;
      const spaceAbove = rect.top - VIEWPORT_PAD;
      let top: number;
      if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
        top = Math.min(vh - menuHeight - VIEWPORT_PAD, rect.bottom + 6);
      } else {
        top = Math.max(VIEWPORT_PAD, rect.top - menuHeight - 6);
      }
      top = Math.max(VIEWPORT_PAD, top);
      const left = Math.max(
        VIEWPORT_PAD,
        Math.min(rect.right - MENU_WIDTH, vw - MENU_WIDTH - VIEWPORT_PAD)
      );
      setCoords({ top, left, ready: true });
    };

    window.addEventListener('keydown', handleKey);
    window.addEventListener('resize', repositionOrClose);
    window.addEventListener('scroll', repositionOrClose, true);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', repositionOrClose);
      window.removeEventListener('scroll', repositionOrClose, true);
    };
  }, [anchorEl, onClose, open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[79]"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-hidden="true"
      />
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel}
        style={{
          position: 'fixed',
          top: coords.top,
          left: coords.left,
          width: MENU_WIDTH,
          maxHeight: `calc(100dvh - ${VIEWPORT_PAD * 2}px)`,
          overflowY: 'auto',
          visibility: coords.ready ? 'visible' : 'hidden',
        }}
        className="z-[80] rounded-2xl border-2 border-[#1F2430] bg-white p-1.5 shadow-sticker dark:border-amber-400/50 dark:bg-[#141B30]"
      >
        {children}
      </div>
    </>,
    document.body
  );
}
