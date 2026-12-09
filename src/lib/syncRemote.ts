// The server side of sync: one `sync` call (supabase/migrations/…_sync_tables.sql) that
// pushes rows and returns the rows other devices changed.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Entity } from './changeLog';
import { ProRequiredError, type SyncRemote } from './syncEngine';
import { fromPulledRows, type PulledRow } from './syncRows';

export { ProRequiredError };

/** The response's table names, per entity. */
const TABLES: [Entity, string][] = [
  ['task', 'tasks'],
  ['label', 'labels'],
  ['subtask', 'subtasks'],
  ['setting', 'settings'],
];

type Response = Record<string, PulledRow[]> & { version: number; skipped: number };

export function createSupabaseSyncRemote(client: SupabaseClient): SyncRemote {
  return {
    sync: async (since, rows) => {
      const { data, error } = await client.rpc('sync', { since, changes: rows });
      if (error?.hint === 'pro_required') throw new ProRequiredError();
      if (error) throw error;
      const response = data as Response;
      return {
        version: Number(response.version),
        skipped: Number(response.skipped ?? 0),
        changes: TABLES.flatMap(([entity, table]) => fromPulledRows(entity, response[table] ?? [])),
      };
    },
  };
}
