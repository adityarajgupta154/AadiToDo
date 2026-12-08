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

    const updateViewportVars = () => {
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

      root.style.setProperty('--vv-height', `${vvHeight}px`);
      root.style.setProperty('--keyboard-inset', keyboardLikelyOpen ? `${rawInset}px` : '0px');
      root.classList.toggle('keyboard-open', keyboardLikelyOpen);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 768 || !isEditableInput(e.target)) return;
      const targetEl = e.target;
      updateViewportVars();

      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        updateViewportVars();
        const vv = window.visualViewport;
        const visibleBottom = (vv?.offsetTop ?? 0) + (vv?.height ?? window.innerHeight) - 24;
        const rect = targetEl.getBoundingClientRect();
        if (rect.bottom > visibleBottom || rect.top < 72) {
          targetEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 260);
    };

    const onFocusOut = () => {
      window.setTimeout(updateViewportVars, 100);
    };

    updateViewportVars();
    window.addEventListener('resize', updateViewportVars, { passive: true });
    window.visualViewport?.addEventListener('resize', updateViewportVars);
    window.visualViewport?.addEventListener('scroll', updateViewportVars);
    document.addEventListener('focusin', onFocusIn, { passive: true });
    document.addEventListener('focusout', onFocusOut, { passive: true });

    return () => {
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      window.removeEventListener('resize', updateViewportVars);
      window.visualViewport?.removeEventListener('resize', updateViewportVars);
      window.visualViewport?.removeEventListener('scroll', updateViewportVars);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      root.classList.remove('keyboard-open');
      root.style.removeProperty('--keyboard-inset');
      root.style.removeProperty('--vv-height');
    };
  }, []);
}
