import { useEffect } from 'react';
import { useTaskStore } from '../store/taskStore';
import { useIntegrationStore } from '../store/integrationStore';
import { useGeneralStore } from '../store/generalStore';
import { toast } from '../store/toastStore';
import { addTaskFromText } from '../lib/actions';
import { OPEN_STATS_EVENT, OPEN_WEEKLY_REVIEW_EVENT } from '../lib/appEvents';
import { isTauri } from '../lib/platform';
import { translate } from '../i18n';
import type { QuickAddPayload } from '../components/quick/QuickWindow';

/**
 * Events the main window answers from outside React: the stats and review requests, text from the
 * global quick-add box, and the window coming back into view.
 */
export function useAppEvents(showStats: () => void, showReview: (week?: string) => void) {
  // Text typed into the global quick-add box (⌥Space) is added here, where the tasks live.
  useEffect(() => {
    if (!isTauri) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    import('@tauri-apps/api/event')
      .then(({ listen }) =>
        listen<QuickAddPayload>('quick-add-text', async ({ payload }) => {
          const task = await addTaskFromText(payload.text);
          if (task) toast(`${translate('Added', useGeneralStore.getState().language)}: ${task.title}`);
        }),
      )
      .then((fn) => {
        if (cancelled) fn();
        else unlisten = fn;
      });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    window.addEventListener(OPEN_STATS_EVENT, showStats);
    return () => window.removeEventListener(OPEN_STATS_EVENT, showStats);
  }, [showStats]);

  useEffect(() => {
    const onReview = (e: Event) => showReview((e as CustomEvent<{ week?: string }>).detail?.week);
    window.addEventListener(OPEN_WEEKLY_REVIEW_EVENT, onReview);
    return () => window.removeEventListener(OPEN_WEEKLY_REVIEW_EVENT, onReview);
  }, [showReview]);

  useEffect(() => {
    const refresh = () => {
      useTaskStore.getState().refreshDay();
      // Picks up calendar changes made elsewhere; a no-op while the cache is fresh.
      useIntegrationStore.getState().ensureEvents(useTaskStore.getState().timeboxDate);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
