import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({ supabase: () => null, supabaseConfig: null }));

import { setSyncSides, useSyncStore } from './syncStore';
import { useAccountStore } from './accountStore';
import { usePlanStore } from './planStore';
import { useTaskStore } from './taskStore';
import { FREE } from '../lib/plans';
import type { SyncLocal, SyncRemote } from '../lib/syncEngine';
import { ProRequiredError } from '../lib/syncEngine';
import { resetStores } from '../test/stores';

const PRO = { plan: 'pro' as const, paidUntil: '2999-01-01' };

function fakeSides(remote: Partial<SyncRemote> = {}) {
  const local: SyncLocal = {
    prepare: vi.fn(async () => 'ready' as const),
    cursor: async () => 0,
    setCursor: async () => {},
    apply: async () => new Map([['task' as const, new Set(['t'])]]),
    observe: async () => {},
    mergeDuplicates: async () => new Map(),
    pending: async () => [{ entity: 'task' as const, rowId: 't', field: 'notes', value: null, hlc: 'h' }],
    markPushed: async () => {},
  };
  const server: SyncRemote = {
    sync: vi.fn(async () => ({
      version: 1,
      skipped: 0,
      changes: [{ entity: 'task' as const, rowId: 't', field: 'title', value: 'x', hlc: 'h' }],
    })),
    ...remote,
  };
  setSyncSides(() => ({ local, remote: server }));
  return { local, server };
}

beforeEach(() => {
  resetStores();
  useAccountStore.setState({ status: 'signed-in', email: 'me@example.com', userId: 'u1' });
  usePlanStore.setState({ entitlement: PRO });
  useSyncStore.setState({ status: 'idle', lastSyncedAt: null, error: null });
});

describe('syncStore', () => {
  it('does nothing on the free plan or signed out', async () => {
    const { server } = fakeSides();
    usePlanStore.setState({ entitlement: FREE });
    await useSyncStore.getState().syncNow();
    useAccountStore.setState({ status: 'signed-out', userId: null });
    usePlanStore.setState({ entitlement: PRO });
    await useSyncStore.getState().syncNow();
    expect(server.sync).not.toHaveBeenCalled();
    expect(useSyncStore.getState().lastSyncedAt).toBeNull();
  });

  it('syncs for the signed-in account and reloads what changed', async () => {
    const { local } = fakeSides();
    const refresh = vi.spyOn(useTaskStore.getState(), 'refresh');
    await useSyncStore.getState().syncNow();
    expect(local.prepare).toHaveBeenCalledWith('u1');
    expect(refresh).toHaveBeenCalledWith(['t']);
    expect(useSyncStore.getState()).toMatchObject({ status: 'idle', error: null });
    expect(useSyncStore.getState().lastSyncedAt).not.toBeNull();
  });

  it('says why a round failed', async () => {
    fakeSides({ sync: async () => Promise.reject(new TypeError('Failed to fetch')) });
    await useSyncStore.getState().syncNow();
    expect(useSyncStore.getState()).toMatchObject({
      status: 'error',
      error: 'Couldn’t reach Cortex. Check your connection.',
    });
    fakeSides({ sync: async () => Promise.reject(new ProRequiredError()) });
    await useSyncStore.getState().syncNow();
    expect(useSyncStore.getState().error).toBe('Sync needs Cortex Pro.');
  });

  it('runs once more when asked during a round', async () => {
    const { server } = fakeSides();
    await Promise.all([useSyncStore.getState().syncNow(), useSyncStore.getState().syncNow()]);
    expect(server.sync).toHaveBeenCalledTimes(2);
  });
});
