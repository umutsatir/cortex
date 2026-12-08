import { useEffect } from 'react';
import { useTaskStore } from '../store/taskStore';
import { openQuickOverlay } from '../store/quickStore';
import { clearTimebox, planMyDay, undoLast } from '../lib/actions';
import { OPEN_SETTINGS_EVENT } from '../lib/appEvents';

/**
 * The main window's keyboard shortcuts: ⌘K palette, ⌘Z undo, and the single keys
 * N, V, B, T, ',', P and C (ignored while typing or with a modifier held).
 */
export function useGlobalShortcuts(togglePalette: () => void) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePalette();
        return;
      }
      // Inputs keep their own text undo.
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        void undoLast();
        return;
      }

      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const s = useTaskStore.getState();
        if (e.key === 'n') {
          e.preventDefault();
          openQuickOverlay(s.currentView, s.today);
        }
        if (e.key === 'v') {
          e.preventDefault();
          s.setView(s.currentView === 'main' ? 'month' : s.currentView === 'month' ? 'today' : 'main');
        }
        if (e.key === 'b') {
          e.preventDefault();
          s.toggleBrainDump();
        }
        if (e.key === 't') {
          e.preventDefault();
          s.toggleTimebox();
        }
        if (e.key === ',') {
          e.preventDefault();
          window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
        }
        if (e.key === 'p') {
          e.preventDefault();
          void planMyDay();
        }
        if (e.key === 'c') {
          e.preventDefault();
          void clearTimebox();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePalette]);
}
