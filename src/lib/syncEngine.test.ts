// Two devices with real SQLite databases syncing through a stand-in for the server that
// follows `sync` and `sync_merge` (supabase/migrations/…_sync_tables.sql): one row per
// record, sparse clocks, a version per account, pull before push.
import { describe, expect, it } from 'vitest';
import { ProRequiredError, PUSH_BATCH, syncOnce, type SyncRemote } from './syncEngine';
import { createSqlSyncLocal } from './sqlSync';
import { createSqlChangeLog } from './sqlChangeLog';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { createSqlLabelRepo } from './sqlLabelRepo';
import { runMigrations } from './migrations';
import type { Entity } from './changeLog';
import { fromPulledRows, type PulledRow, type PushRow } from './syncRows';
import { createTestDb } from '../test/sqlite';
import { makeTask } from '../test/stores';

type ServerRow = { entity: Entity; row: PulledRow; version: number };

function merge(cur: PulledRow | undefined, push: PushRow): PulledRow | null {
  let merged: PulledRow;
  if (!cur) {
    const base = Object.values(push.clocks).sort()[0];
    const clocks = Object.fromEntries(Object.entries(push.clocks).filter(([, h]) => h !== base));
    merged = { ...push.fields, id: push.id, base_hlc: base, clocks };
  } else {
    const winners = Object.entries(push.clocks).filter(([f, h]) => h > (cur.clocks[f] ?? cur.base_hlc));
    if (winners.length === 0) return null;
    merged = { ...cur, clocks: { ...cur.clocks, ...Object.fromEntries(winners) } };
    for (const [f] of winners) merged[f] = push.fields[f] ?? null;
  }
  if (merged.deleted_at != null) {
    for (const key of Object.keys(merged))
      if (!['id', 'deleted_at', 'base_hlc', 'clocks'].includes(key)) merged[key] = null;
  }
  return merged;
}

function createServer(): SyncRemote & { rows: Map<string, ServerRow>; calls: number } {
  const rows = new Map<string, ServerRow>();
  let version = 0;
  const server = {
    rows,
    calls: 0,
    sync: async (since: number, push: PushRow[]) => {
      server.calls++;
      if (push.length > 0) version++;
      const pulled = [...rows.values()].filter((r) => r.version > since);
      for (const p of push) {
        const key = `${p.entity}|${p.id}`;
        const merged = merge(rows.get(key)?.row, p);
        if (merged) rows.set(key, { entity: p.entity, row: merged, version });
      }
      return {
        version,
        skipped: 0,
        changes: pulled.flatMap((r) => fromPulledRows(r.entity, [structuredClone(r.row)])),
      };
    },
  };
  return server;
}

/** Device clocks run ahead of every `updated_at` the repos write, as real ones do. */
const T = Date.parse('2030-01-01T00:00:00.000Z');

async function createDevice(clock: () => number) {
  const db = createTestDb();
  await runMigrations(db);
  const log = createSqlChangeLog(async () => db, clock);
  return {
    tasks: createSqlTaskRepo(async () => db, log),
    labels: createSqlLabelRepo(async () => db, log),
    sync: (server: SyncRemote) =>
      syncOnce(
        createSqlSyncLocal(async () => db, log),
        server,
        'user-1',
      ),
  };
}

describe('syncOnce', () => {
  it('brings a task made on one device to the other, in one request each', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    const phone = await createDevice(() => T + 2000);
    await mac.tasks.create(makeTask({ id: 't1', title: 'Buy milk' }));

    expect((await mac.sync(server)).pushed).toBeGreaterThan(0);
    const result = await phone.sync(server);
    expect(result.touched).toEqual(new Map([['task', new Set(['t1'])]]));
    expect(await phone.tasks.getAll()).toMatchObject([{ id: 't1', title: 'Buy milk' }]);
    expect(server.calls).toBe(2);
    expect(server.rows.size).toBe(1);
  });

  it('merges edits to different fields, and the later edit of the same field wins', async () => {
    const server = createServer();
    let now = 1000;
    const mac = await createDevice(() => T + now);
    const phone = await createDevice(() => T + now);
    await mac.tasks.create(makeTask({ id: 't1', title: 'Draft' }));
    await mac.sync(server);
    await phone.sync(server);

    now = 2000;
    await mac.tasks.update('t1', { notes: 'from the mac', title: 'Mac title' });
    now = 3000;
    await phone.tasks.update('t1', { priority: 'high', title: 'Phone title' });
    await mac.sync(server);
    await phone.sync(server);
    await mac.sync(server);

    for (const device of [mac, phone]) {
      expect(await device.tasks.getAll()).toMatchObject([
        { title: 'Phone title', notes: 'from the mac', priority: 'high' },
      ]);
    }
  });

  it('passes deletes on', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    const phone = await createDevice(() => T + 2000);
    await mac.tasks.create(makeTask({ id: 't1' }));
    await mac.sync(server);
    await phone.sync(server);
    await phone.tasks.delete('t1');
    await phone.sync(server);
    await mac.sync(server);
    expect(await mac.tasks.getAll()).toEqual([]);
    expect(server.rows.get('task|t1')?.row.title).toBeNull();
  });

  it('pushes a big first upload in batches and pulls nothing twice', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    const phone = await createDevice(() => T + 2000);
    for (let i = 0; i < PUSH_BATCH + 20; i++) await mac.tasks.create(makeTask({ id: `t${i}` }));
    await mac.sync(server);
    expect(server.calls).toBe(2);
    expect(server.rows.size).toBe(PUSH_BATCH + 20);

    await phone.sync(server);
    expect(await phone.tasks.getAll()).toHaveLength(PUSH_BATCH + 20);
    expect(await phone.sync(server)).toMatchObject({ pulled: 0, pushed: 0 });
  });

  it('makes one small request when there is nothing to push', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    await mac.sync(server);
    const calls = server.calls;
    expect(await mac.sync(server)).toMatchObject({ pulled: 0, pushed: 0 });
    expect(server.calls).toBe(calls + 1);
  });

  it('keeps unpushed local changes when the request fails, and sends them next time', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    await mac.tasks.create(makeTask({ id: 't1' }));
    const offline: SyncRemote = { sync: async () => Promise.reject(new Error('Failed to fetch')) };
    await expect(mac.sync(offline)).rejects.toThrow('Failed to fetch');
    expect(server.rows.size).toBe(0);
    await mac.sync(server);
    expect(server.rows.size).toBe(1);
  });

  it('still pulls when the server refuses the push, and keeps the edits for later', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    const phone = await createDevice(() => T + 2000);
    await mac.tasks.create(makeTask({ id: 't1', title: 'From the mac' }));
    await mac.sync(server);
    await phone.tasks.create(makeTask({ id: 't2' }));

    const lapsed: SyncRemote = {
      sync: async (since, rows) => {
        if (rows.length > 0) throw new ProRequiredError();
        return server.sync(since, rows);
      },
    };
    const result = await phone.sync(lapsed);
    expect(result.refused).toBe(true);
    expect((await phone.tasks.getAll()).map((t) => t.id).sort()).toEqual(['t1', 't2']);
    expect(server.rows.has('task|t2')).toBe(false);
    await phone.sync(server);
    expect(server.rows.has('task|t2')).toBe(true);
  });

  it('makes one label of the same name made on two devices, on both', async () => {
    const server = createServer();
    const mac = await createDevice(() => T + 1000);
    const phone = await createDevice(() => T + 2000);
    await mac.labels.create({ id: 'label-b', name: 'Work', color: '#10B981' });
    await mac.tasks.create(makeTask({ id: 't1', label: 'label-b' }));
    await phone.labels.create({ id: 'label-a', name: ' work ', color: '#6366F1' });
    await phone.tasks.create(makeTask({ id: 't2', label: 'label-a' }));

    await mac.sync(server);
    await phone.sync(server); // pulls the mac's "Work" and merges into its own
    await phone.sync(server); // pushes the merge
    await mac.sync(server);

    for (const device of [mac, phone]) {
      expect(await device.labels.getAll()).toMatchObject([{ id: 'label-a' }]);
      expect((await device.tasks.getAll()).map((t) => t.label)).toEqual(['label-a', 'label-a']);
    }
  });
});
