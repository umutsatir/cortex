// The local side of sync in SQLite: applying pulled changes, the first upload of data from
// before the change log, and the pull position. Runs over any `SqlDb` (Node's SQLite in tests).
import type { Change, ChangeLog, Entity } from './changeLog';
import type { SyncLocal } from './syncEngine';
import { decodeHlc, encodeHlc } from './hlc';
import { deviceId } from './sqlChangeLog';
import type { SqlDb } from './sqlDb';

/** The fields sync may write, per entity; others (from a newer version) are kept but not applied. */
const FIELDS: Record<Exclude<Entity, 'setting'>, readonly string[]> = {
  task: [
    'title',
    'is_completed',
    'scheduled_date',
    'timebox_start',
    'timebox_end',
    'eisenhower_quadrant',
    'due_date',
    'estimated_minutes',
    'priority',
    'label',
    'notes',
    'recurrence',
    'completed_at',
    'created_at',
    'deleted_at',
  ],
  label: ['name', 'color', 'deleted_at'],
  subtask: ['task_id', 'title', 'is_completed', 'position', 'deleted_at'],
};

const TABLE = { task: 'tasks', label: 'labels', subtask: 'subtasks' } as const;

/** A row that only exists through a pulled field, filled in by the rest of its fields. */
const PLACEHOLDER = {
  task: "INSERT INTO tasks (id, title, created_at, updated_at) VALUES ($1, '', $2, $2)",
  label: "INSERT INTO labels (id, name, color, created_at, updated_at) VALUES ($1, '', '#64748B', $2, $2)",
  subtask: `INSERT INTO subtasks (id, task_id, title, position, created_at, updated_at)
    VALUES ($1, '', '', 0, $2, $2)`,
} as const;

const toSql = (v: unknown) => (typeof v === 'boolean' ? (v ? 1 : 0) : (v ?? null));

/** Writes one pulled field into its table; false for a field this version doesn't know. */
async function writeField(db: SqlDb, c: Change, now: string): Promise<boolean> {
  if (c.entity === 'setting') {
    if (c.field !== 'value') return false;
    await db.execute(
      `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [c.rowId, JSON.stringify(c.value ?? null), now],
    );
    return true;
  }
  if (!FIELDS[c.entity].includes(c.field)) return false;
  await db.execute(`${PLACEHOLDER[c.entity]} ON CONFLICT(id) DO NOTHING`, [c.rowId, now]);
  // `c.field` is one of FIELDS, never text from the server, so it's safe in the SQL.
  await db.execute(`UPDATE ${TABLE[c.entity]} SET ${c.field} = $2, updated_at = $3 WHERE id = $1`, [
    c.rowId,
    toSql(c.value),
    now,
  ]);
  return true;
}

/** The wall-clock time of a pulled change, as the row's `updated_at` (see `queueEverything`). */
function pulledAt(hlc: string): string | null {
  const ms = decodeHlc(hlc).ms;
  return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;
}

/** Ids of the records a pull changed, per entity (setting ids are their keys). */
export type Touched = Map<Entity, Set<string>>;

/**
 * Applies pulled changes that are newer than this device's value of the same field (last
 * writer wins, per field) and logs their times. Returns the records it changed.
 */
export async function applyRemote(db: SqlDb, changes: Change[], now = new Date().toISOString()): Promise<Touched> {
  const touched: Touched = new Map();
  for (const c of changes) {
    const [local] = await db.select<{ hlc: string }[]>(
      'SELECT hlc FROM changes WHERE entity = $1 AND row_id = $2 AND field = $3',
      [c.entity, c.rowId, c.field],
    );
    if (local && local.hlc >= c.hlc) continue;
    if (await writeField(db, c, pulledAt(c.hlc) ?? now))
      touched.set(c.entity, (touched.get(c.entity) ?? new Set()).add(c.rowId));
    await db.execute(
      `INSERT INTO changes (entity, row_id, field, value, hlc, pushed) VALUES ($1, $2, $3, NULL, $4, 1)
       ON CONFLICT(entity, row_id, field) DO UPDATE SET value = NULL, hlc = excluded.hlc, pushed = 1`,
      [c.entity, c.rowId, c.field, c.hlc],
    );
  }
  return touched;
}

type Row = Record<string, unknown> & { updated_at: string };

/** The log entries for data written before the change log existed, timed at its last edit. */
function seedChanges(entity: Entity, rowId: string, row: Row, fields: Record<string, unknown>, node: string) {
  // Times from `updated_at`, below anything the clock has stamped since: a real later edit on
  // another device always beats this upload.
  const hlc = encodeHlc({ ms: Date.parse(row.updated_at) || 0, counter: 0, node });
  return Object.entries(fields).map(([field, value]) => ({ entity, rowId, field, value, hlc }));
}

const bool = (v: unknown) => Boolean(v);

async function seedRows(db: SqlDb, node: string): Promise<Change[]> {
  const out: Change[] = [];
  // A deleted row only needs its delete sent; the server drops the rest anyway.
  const pick = (row: Row, fields: readonly string[]) =>
    row.deleted_at ? { deleted_at: row.deleted_at } : Object.fromEntries(fields.map((f) => [f, row[f] ?? null]));
  for (const row of await db.select<Row[]>('SELECT * FROM tasks')) {
    const fields = row.deleted_at
      ? pick(row, FIELDS.task)
      : { ...pick(row, FIELDS.task), is_completed: bool(row.is_completed) };
    out.push(...seedChanges('task', row.id as string, row, fields, node));
  }
  for (const row of await db.select<Row[]>('SELECT * FROM labels')) {
    out.push(...seedChanges('label', row.id as string, row, pick(row, FIELDS.label), node));
  }
  for (const row of await db.select<Row[]>('SELECT * FROM subtasks')) {
    const fields = row.deleted_at
      ? pick(row, FIELDS.subtask)
      : { ...pick(row, FIELDS.subtask), is_completed: bool(row.is_completed) };
    out.push(...seedChanges('subtask', row.id as string, row, fields, node));
  }
  for (const row of await db.select<Row[]>('SELECT * FROM settings')) {
    out.push(...seedChanges('setting', row.key as string, row, { value: JSON.parse(row.value as string) }, node));
  }
  return out;
}

const meta = async (db: SqlDb, key: string) =>
  (await db.select<{ value: string }[]>('SELECT value FROM sync_meta WHERE key = $1', [key]))[0]?.value ?? null;

const setMeta = (db: SqlDb, key: string, value: string) =>
  db.execute('INSERT INTO sync_meta (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = $2', [
    key,
    value,
  ]);

/** What `prepareSync` did: nothing, queued everything for upload, or met another account's data. */
export type Preparation = 'ready' | 'uploading' | 'other-account';

/**
 * Gets this database ready to sync with `account`. The first time (or after the server's
 * tables changed shape) every record is queued for upload and pulling starts over. When
 * another account synced here before, its records stay on this Mac but are never uploaded
 * to this one: only what's written from now on is.
 *
 * Safe to run while the app writes, and to run again if it stops halfway: nothing is deleted,
 * and a field already waiting to be pushed keeps its newer value and time.
 */
export async function prepareSync(db: SqlDb, account: string): Promise<Preparation> {
  const key = `${account}#${SYNC_FORMAT}`;
  const stored = await meta(db, 'sync_account');
  if (stored === key) return 'ready';

  const previous = stored?.split('#')[0] ?? null;
  const otherAccount = previous !== null && previous !== account;
  const [{ hlc: latest }] = await db.select<{ hlc: string | null }[]>('SELECT MAX(hlc) AS hlc FROM changes');
  if (otherAccount) {
    // Everything logged so far belongs to the other account; later reseeds skip it too.
    await setMeta(db, 'upload_after', latest ?? '');
    await db.execute('UPDATE changes SET pushed = 1, value = NULL WHERE pushed = 0 AND hlc <= $1', [latest ?? '']);
  } else {
    await queueEverything(db);
  }
  await setMeta(db, 'pull_cursor', '0');
  await setMeta(db, 'sync_account', key);
  return otherAccount ? 'other-account' : 'uploading';
}

/** Queues every record for upload, except fields last written before `upload_after`. */
async function queueEverything(db: SqlDb) {
  const node = await deviceId(db);
  const floor = (await meta(db, 'upload_after')) ?? '';
  const times = new Map(
    (
      await db.select<{ entity: string; row_id: string; field: string; hlc: string }[]>(
        'SELECT entity, row_id, field, hlc FROM changes',
      )
    ).map((r) => [`${r.entity}|${r.row_id}|${r.field}`, r.hlc]),
  );
  for (const c of await seedRows(db, node)) {
    const logged = times.get(`${c.entity}|${c.rowId}|${c.field}`);
    if (floor && (logged ?? '') <= floor) continue;
    // A field the log knows keeps its time, unless the row was saved later without being logged
    // (by a version before 0.8 on the same database): then that save's time, so it wins on the
    // server. A field waiting to be pushed with a newer time is left as it is.
    await db.execute(
      `INSERT INTO changes (entity, row_id, field, value, hlc, pushed) VALUES ($1, $2, $3, $4, $5, 0)
       ON CONFLICT(entity, row_id, field) DO UPDATE SET value = excluded.value, pushed = 0,
         hlc = MAX(changes.hlc, excluded.hlc)
       WHERE changes.pushed = 1 OR changes.hlc < excluded.hlc`,
      [c.entity, c.rowId, c.field, JSON.stringify(c.value ?? null), c.hlc],
    );
  }
}

/**
 * Bumped when every device must upload everything again: 2 for the row-per-record tables,
 * 3 to send edits older versions saved without logging them. See `prepareSync`.
 */
const SYNC_FORMAT = 3;

/** The account version this device has pulled up to. */
export const pullCursor = async (db: SqlDb) => Number((await meta(db, 'pull_cursor')) ?? 0);

export const setPullCursor = (db: SqlDb, seq: number) => setMeta(db, 'pull_cursor', String(seq));

/** The engine's local side (see `syncEngine.ts`) over this database and its change log. */
export function createSqlSyncLocal(getDb: () => Promise<SqlDb>, log: ChangeLog): SyncLocal {
  return {
    prepare: async (account) => prepareSync(await getDb(), account),
    cursor: async () => pullCursor(await getDb()),
    setCursor: async (seq) => {
      await setPullCursor(await getDb(), seq);
    },
    apply: async (changes) => applyRemote(await getDb(), changes),
    observe: log.observe,
    pending: log.pending,
    markPushed: log.markPushed,
  };
}
