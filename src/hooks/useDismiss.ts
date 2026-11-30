import { useEffect, type RefObject } from 'react';

/** Closes a popover on Escape or on a mouse press outside both it and its anchor. */
export function useDismiss(
  popoverRef: RefObject<HTMLElement | null>,
  anchorEl: HTMLElement,
  onClose: () => void,
) {
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!popoverRef.current?.contains(e.target as Node) && !anchorEl.contains(e.target as Node)) {
        onClose();
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverRef, anchorEl, onClose]);
}
