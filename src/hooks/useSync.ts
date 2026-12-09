import { useEffect } from 'react';
import { onLocalChange } from '../lib/db';
import { useAccountStore } from '../store/accountStore';
import { useSyncStore } from '../store/syncStore';
import { usePaidFeature } from './usePaidFeature';

/** Picks up other devices' changes while the app is open, even if nothing happens here. */
const INTERVAL_MS = 5 * 60_000;
/** Waits for a burst of edits (typing a title, dragging) to settle, then sends them in one request. */
const AFTER_EDIT_MS = 5_000;
/** Coming back to the window syncs, but not more often than this. */
const FOCUS_MIN_GAP_MS = 30_000;

/**
 * Keeps a signed-in Pro account in sync with few requests: on launch, 5 s after the last local
 * edit, when the window comes back (at most every 30 s) and every 5 minutes. Each sync is
 * usually one request. Off (no timers, no network) otherwise.
 */
export function useSync() {
  const allowed = usePaidFeature('sync');
  const userId = useAccountStore((s) => (s.status === 'signed-in' ? s.userId : null));
  const on = allowed && userId !== null;

  useEffect(() => {
    if (!on) return;
    const sync = () => void useSyncStore.getState().syncNow();
    let pending: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      clearTimeout(pending);
      pending = setTimeout(sync, AFTER_EDIT_MS);
    };
    let lastFocusSync = 0;
    const onFocus = () => {
      if (Date.now() - lastFocusSync < FOCUS_MIN_GAP_MS) return;
      lastFocusSync = Date.now();
      sync();
    };
    const onVisible = () => document.visibilityState === 'visible' && onFocus();

    sync();
    const timer = setInterval(sync, INTERVAL_MS);
    const stopListening = onLocalChange(soon);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(pending);
      clearInterval(timer);
      stopListening();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [on, userId]);
}
