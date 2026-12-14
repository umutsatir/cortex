import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseSyncRemote } from './syncRemote';
import { ProRequiredError } from './syncEngine';

const H1 = '001765000001000-00000-aaaaaaaaaaaaaaaa';

const clientWith = (result: { data?: unknown; error?: unknown }) => {
  const rpc = vi.fn(async () => ({ data: result.data ?? null, error: result.error ?? null }));
  return { client: { rpc } as unknown as SupabaseClient, rpc };
};

describe('createSupabaseSyncRemote', () => {
  it('sends rows in one call and spreads every table of the answer into field changes', async () => {
    const { client, rpc } = clientWith({
      data: {
        version: 7,
        skipped: 0,
        tasks: [{ id: 't1', title: 'A', deleted_at: null, base_hlc: H1, clocks: {} }],
        labels: [],
        subtasks: [],
        settings: [{ id: 'language', value: 'tr', base_hlc: H1, clocks: {} }],
      },
    });
    const rows = [{ entity: 'task' as const, id: 't1', fields: { title: 'A' }, clocks: { title: H1 } }];
    const response = await createSupabaseSyncRemote(client).sync(3, rows);
    expect(rpc).toHaveBeenCalledWith('sync', { since: 3, changes: rows });
    expect(response.version).toBe(7);
    expect(response.changes).toEqual([
      { entity: 'task', rowId: 't1', field: 'title', value: 'A', hlc: H1 },
      { entity: 'task', rowId: 't1', field: 'deleted_at', value: null, hlc: H1 },
      { entity: 'setting', rowId: 'language', field: 'value', value: 'tr', hlc: H1 },
    ]);
  });

  it('turns the server’s plan refusal into ProRequiredError, and passes other errors on', async () => {
    const refused = clientWith({ error: { message: 'sync needs Cortex Pro', hint: 'pro_required' } });
    await expect(createSupabaseSyncRemote(refused.client).sync(0, [])).rejects.toBeInstanceOf(ProRequiredError);
    const failed = clientWith({ error: { message: 'boom' } });
    await expect(createSupabaseSyncRemote(failed.client).sync(0, [])).rejects.toEqual({ message: 'boom' });
  });
});
