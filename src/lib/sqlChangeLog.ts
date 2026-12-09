// The change log in SQLite (`changes` and `sync_meta`, migration 5).
import type { Change, ChangeLog, Entity } from './changeLog';
import { decodeHlc, encodeHlc, newHlcNode, receiveHlc, tickHlc, type Hlc } from './hlc';
import type { SqlDb } from './sqlDb';

type ChangeRow = { entity: Entity; row_id: string; field: string; value: string | null; hlc: string };

/** This device's id, made on first use. Two windows may race; both end up with the stored one. */
export async function deviceId(db: SqlDb): Promise<string> {
  const read = () => db.select<{ value: string }[]>("SELECT value FROM sync_meta WHERE key = 'device_id'");
  const [row] = await read();
  if (row) return row.value;
  await db.execute("INSERT INTO sync_meta (key, value) VALUES ('device_id', $1) ON CONFLICT(key) DO NOTHING", [
    newHlcNode(),
  ]);
  return (await read())[0].value;
}

/** The clock continues from the latest time in the log, so it never goes back across restarts. */
async function loadClock(db: SqlDb): Promise<Hlc> {
  const node = await deviceId(db);
  const [{ hlc }] = await db.select<{ hlc: string | null }[]>('SELECT MAX(hlc) AS hlc FROM changes');
  return hlc ? { ...decodeHlc(hlc), node } : { ms: 0, counter: 0, node };
}

export function createSqlChangeLog(getDb: () => Promise<SqlDb>, now: () => number = Date.now): ChangeLog {
  let clock: Promise<Hlc> | null = null;
  const getClock = () => {
    clock ??= getDb()
      .then(loadClock)
      .catch((e: unknown) => {
        clock = null; // let the next write try again
        throw e;
      });
    return clock;
  };

  return {
    record: async (entity, rowId, fields) => {
      const entries = Object.entries(fields);
      if (entries.length === 0) return;
      // Tick synchronously after the await, so concurrent writes get distinct times.
      const next = tickHlc(await getClock(), now());
      clock = Promise.resolve(next);
      const hlc = encodeHlc(next);
      const values = entries.map((_, i) => `($1, $2, $${i * 2 + 4}, $${i * 2 + 5}, $3, 0)`).join(', ');
      const db = await getDb();
      await db.execute(
        `INSERT INTO changes (entity, row_id, field, value, hlc, pushed) VALUES ${values}
         ON CONFLICT(entity, row_id, field) DO UPDATE SET value = excluded.value, hlc = excluded.hlc, pushed = 0`,
        [entity, rowId, hlc, ...entries.flatMap(([field, value]) => [field, JSON.stringify(value ?? null)])],
      );
    },

    pending: async () => {
      const db = await getDb();
      const rows = await db.select<ChangeRow[]>(
        'SELECT entity, row_id, field, value, hlc FROM changes WHERE pushed = 0 ORDER BY hlc',
      );
      return rows.map((r): Change => ({
        entity: r.entity,
        rowId: r.row_id,
        field: r.field,
        value: r.value === null ? null : (JSON.parse(r.value) as unknown),
        hlc: r.hlc,
      }));
    },

    observe: async (hlc) => {
      const next = receiveHlc(await getClock(), decodeHlc(hlc), now());
      clock = Promise.resolve(next);
    },

    markPushed: async (changes) => {
      const db = await getDb();
      for (const c of changes) {
        await db.execute(
          // The value was only kept to be sent; the time stays, to compare with pulled changes.
          'UPDATE changes SET pushed = 1, value = NULL WHERE entity = $1 AND row_id = $2 AND field = $3 AND hlc = $4',
          [c.entity, c.rowId, c.field, c.hlc],
        );
      }
    },
  };
}
