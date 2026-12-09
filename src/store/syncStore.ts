// Runs sync rounds (see `lib/syncEngine.ts`) for a signed-in Pro account and reloads the
// stores other devices changed. Free or signed out, it does nothing: no network, no errors.
import { create } from 'zustand';
import type { Entity } from '../lib/changeLog';
import { changeLog, getDb } from '../lib/db';
import { isTauri } from '../lib/platform';
import { createSqlSyncLocal } from '../lib/sqlSync';
import { supabase } from '../lib/supabase';
import { ProRequiredError, syncOnce, type SyncLocal, type SyncRemote } from '../lib/syncEngine';
import { createSupabaseSyncRemote } from '../lib/syncRemote';
import { useAccountStore } from './accountStore';
import { useLabelStore } from './labelStore';
import { canUseNow } from './planStore';
import { refreshSettings } from './settingsSync';
import { useGeneralStore } from './generalStore';
import { toast } from './toastStore';
import { translate } from '../i18n';
import { useSubtaskStore } from './subtaskStore';
import { useTaskStore } from './taskStore';

export type SyncStatus = 'idle' | 'syncing' | 'error';

interface SyncStore {
  status: SyncStatus;
  /** ISO time of the last round that finished. */
  lastSyncedAt: string | null;
  /** i18n key of the last failure, cleared by the next good round. */
  error: string | null;
  /** Runs a round now, or right after the one in progress. */
  syncNow: () => Promise<void>;
}

/** Both sides of a sync, swappable in tests. */
let sides: () => { local: SyncLocal; remote: SyncRemote } | null = () => {
  const client = supabase();
  if (!client || !isTauri) return null;
  return {
    local: createSqlSyncLocal(getDb, changeLog),
    remote: createSupabaseSyncRemote(client),
  };
};

export function setSyncSides(next: typeof sides) {
  sides = next;
}

/** Reads the records another device changed back into their store. */
const REFRESH: Record<Entity, (ids: string[]) => Promise<void>> = {
  task: (ids) => useTaskStore.getState().refresh(ids),
  label: (ids) => useLabelStore.getState().refresh(ids),
  subtask: (ids) => useSubtaskStore.getState().refresh(ids),
  setting: refreshSettings,
};

const t = (key: string) => translate(key, useGeneralStore.getState().language);

/** Who to sync for: a signed-in account whose plan includes sync. */
function account(): string | null {
  const { status, userId } = useAccountStore.getState();
  return status === 'signed-in' && userId && canUseNow('sync') ? userId : null;
}

const messageFor = (e: unknown) =>
  e instanceof ProRequiredError
    ? 'Sync needs Cortex Pro.'
    : /fetch|network/i.test(String(e))
      ? 'Couldn’t reach Cortex. Check your connection.'
      : 'Sync failed. It’ll try again shortly.';

let running: Promise<void> | null = null;
let again = false;

export const useSyncStore = create<SyncStore>((set) => {
  async function round() {
    const user = account();
    const both = sides();
    if (!user || !both) return;
    set({ status: 'syncing' });
    try {
      const { touched, preparation, refused } = await syncOnce(both.local, both.remote, user);
      await Promise.all([...touched].map(([entity, ids]) => REFRESH[entity]([...ids])));
      if (preparation === 'other-account') {
        toast(t('This Mac has tasks from another account. They stay here and aren’t uploaded to this one.'));
      }
      if (refused) set({ status: 'error', error: 'Sync needs Cortex Pro.' });
      else set({ status: 'idle', lastSyncedAt: new Date().toISOString(), error: null });
    } catch (e) {
      console.error('[sync] Round failed', e);
      set({ status: 'error', error: messageFor(e) });
    }
  }

  return {
    status: 'idle',
    lastSyncedAt: null,
    error: null,

    syncNow: async () => {
      if (running) {
        again = true;
        return running;
      }
      running = (async () => {
        do {
          again = false;
          await round();
        } while (again);
      })();
      try {
        await running;
      } finally {
        running = null;
      }
    },
  };
});
