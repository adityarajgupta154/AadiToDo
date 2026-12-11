import { useEffect, useState } from 'react';
import { AnimatePresence, m as motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { usePrefersReducedMotion } from '@/hooks/useResponsive';
import { useRoadmapStore } from '@/store/useRoadmapStore';

function isTextInputActive(): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select' || el.isContentEditable) return true;
  if (tag === 'input') {
    const type = (el as HTMLInputElement).type;
    return type !== 'checkbox' && type !== 'radio' && type !== 'range' && type !== 'button' && type !== 'submit';
  }
  return false;
}

export function BackToTopButton() {
  const [scrolledPast, setScrolledPast] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const reduced = usePrefersReducedMotion();

  const briefingOpen = useRoadmapStore((s) => s.briefingOpen);
  const practiceOpen = useRoadmapStore((s) => s.practiceModalOpen);
  const paletteOpen = useRoadmapStore((s) => s.commandPaletteOpen);
  const shortcutsOpen = useRoadmapStore((s) => s.shortcutsModalOpen);
  const notifOpen = useRoadmapStore((s) => s.notificationPanelOpen);

  useEffect(() => {
    const onScroll = () => setScrolledPast(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const checkDialogs = () => setDialogOpen(Boolean(document.querySelector('[role="dialog"]')));
    checkDialogs();
    const observer = new MutationObserver(checkDialogs);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateKeyboard = () => {
      if (window.innerWidth >= 768) {
        setKeyboardOpen(false);
        return;
      }
      const vv = window.visualViewport;
      const shrunk = vv ? window.innerHeight - vv.height > 120 : false;
      setKeyboardOpen(shrunk || isTextInputActive());
    };
    window.addEventListener('focusin', updateKeyboard);
    window.addEventListener('focusout', updateKeyboard);
    window.visualViewport?.addEventListener('resize', updateKeyboard);
    return () => {
      window.removeEventListener('focusin', updateKeyboard);
      window.removeEventListener('focusout', updateKeyboard);
      window.visualViewport?.removeEventListener('resize', updateKeyboard);
    };
  }, []);

  const overlayActive =
    dialogOpen || keyboardOpen || briefingOpen || practiceOpen || paletteOpen || shortcutsOpen || notifOpen;
  const visible = scrolledPast && !overlayActive;

  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleClick}
          aria-label="Back to top"
          title="Back to top"
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: reduced ? 0.08 : 0.2, ease: 'easeOut' }}
          className="fixed bottom-[calc(8.75rem+env(safe-area-inset-bottom))] right-3 z-30 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-2 border-[#1F2430] bg-white/95 text-brand-red-deep shadow-sticker-sm backdrop-blur-md transition-colors hover:bg-ribbon-red hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red dark:border-amber-400/70 dark:bg-[#151a26]/95 sm:right-4 md:bottom-24 md:right-6"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
