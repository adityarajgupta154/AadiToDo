// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-D2XSDZIBBB
import { useEffect } from 'react';

function isEditableInput(target: EventTarget | null): target is HTMLElement {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select' || target.isContentEditable) return true;
  if (tag === 'input') {
    const type = (target as HTMLInputElement).type;
    return (
      type !== 'checkbox' &&
      type !== 'radio' &&
      type !== 'range' &&
      type !== 'button' &&
      type !== 'submit' &&
      type !== 'reset' &&
      type !== 'file'
    );
  }
  return false;
}

/**
 * Syncs mobile soft-keyboard inset CSS variables (--keyboard-inset, --vv-height)
 * via VisualViewport API and scrolls focused inputs cleanly above the keyboard.
 */
export function useKeyboardViewportSetup(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    let baselineHeight = window.innerHeight;
    let scrollTimer: number | null = null;
    let rafId = 0;
    let prevVvHeight = -1;
    let prevInset = -1;
    let prevKeyboardOpen = false;

    const applyViewportVars = () => {
      rafId = 0;
      const vv = window.visualViewport;
      const vvHeight = Math.round(vv?.height ?? window.innerHeight);
      const vvOffsetTop = Math.round(vv?.offsetTop ?? 0);

      if (vvHeight > baselineHeight) {
        baselineHeight = vvHeight;
      }

      const rawInset = Math.max(0, window.innerHeight - vvHeight - vvOffsetTop);
      const isMobileWidth = window.innerWidth < 768;
      const keyboardLikelyOpen =
        isMobileWidth &&
        (rawInset > 120 || baselineHeight - vvHeight > 140) &&
        isEditableInput(document.activeElement);
      const nextInset = keyboardLikelyOpen ? rawInset : 0;

      if (vvHeight !== prevVvHeight) {
        prevVvHeight = vvHeight;
        root.style.setProperty('--vv-height', `${vvHeight}px`);
      }
      if (nextInset !== prevInset) {
        prevInset = nextInset;
        root.style.setProperty('--keyboard-inset', `${nextInset}px`);
      }
      if (keyboardLikelyOpen !== prevKeyboardOpen) {
        prevKeyboardOpen = keyboardLikelyOpen;
        root.classList.toggle('keyboard-open', keyboardLikelyOpen);
      }
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(applyViewportVars);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 768 || !isEditableInput(e.target)) return;
      const targetEl = e.target;
      applyViewportVars();

      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        applyViewportVars();
        const vv = window.visualViewport;
        const visibleBottom = (vv?.offsetTop ?? 0) + (vv?.height ?? window.innerHeight) - 24;
        const rect = targetEl.getBoundingClientRect();
        if (rect.bottom > visibleBottom || rect.top < 72) {
          targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 260);
    };

    const onFocusOut = () => {
      window.setTimeout(scheduleUpdate, 100);
    };

    applyViewportVars();
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.visualViewport?.addEventListener('resize', scheduleUpdate, { passive: true });
    window.visualViewport?.addEventListener('scroll', scheduleUpdate, { passive: true });
    document.addEventListener('focusin', onFocusIn, { passive: true });
    document.addEventListener('focusout', onFocusOut, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      window.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('scroll', scheduleUpdate);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      root.classList.remove('keyboard-open');
      root.style.removeProperty('--keyboard-inset');
      root.style.removeProperty('--vv-height');
    };
  }, []);
}
