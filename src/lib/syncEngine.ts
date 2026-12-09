// One sync round, as few requests as possible: each `sync` call pushes up to PUSH_BATCH rows
// and pulls what other devices changed since the last call. Usually that's one request.
import type { Change } from './changeLog';
import type { Preparation, Touched } from './sqlSync';
import { toPushRows, type PushRow } from './syncRows';

/** The server takes at most this many rows per call (see `sync` in supabase/migrations). */
export const PUSH_BATCH = 500;

export interface SyncLocal {
  prepare: (account: string) => Promise<Preparation>;
  /** The account version this device has pulled up to. */
  cursor: () => Promise<number>;
  setCursor: (version: number) => Promise<void>;
  /** Applies the changes newer than the local value; returns the records it changed. */
  apply: (changes: Change[]) => Promise<Touched>;
  /** Moves the local clock past a pulled time. */
  observe: (hlc: string) => Promise<void>;
  /** Folds together records two devices made separately (same-named labels); logged to push. */
  mergeDuplicates: () => Promise<Touched>;
  pending: () => Promise<Change[]>;
  markPushed: (changes: Change[]) => Promise<void>;
}

export interface SyncResponse {
  version: number;
  /** What other devices changed since `since`, as field changes. */
  changes: Change[];
  /** Pushed rows the server couldn't store (malformed); logged, never retried. */
  skipped: number;
}

export interface SyncRemote {
  sync: (since: number, rows: PushRow[]) => Promise<SyncResponse>;
}

export interface SyncResult {
  pulled: number;
  pushed: number;
  /** The records that changed here, so only those are read again. */
  touched: Touched;
  preparation: Preparation;
  /** The server refused this device's changes (plan ended); what others wrote was still pulled. */
  refused: boolean;
}

/** Thrown when the server refuses a push because the plan doesn't include sync. */
export class ProRequiredError extends Error {
  constructor() {
    super('Sync needs Cortex Pro');
  }
}

const latest = (changes: Change[]) => changes.reduce((max, c) => (c.hlc > max ? c.hlc : max), '');

/** The pending changes split so that no call carries more than PUSH_BATCH rows. */
function batches(pending: Change[]): Change[][] {
  const byRow = new Map<string, Change[]>();
  for (const c of pending) {
    const key = `${c.entity}|${c.rowId}`;
    byRow.set(key, [...(byRow.get(key) ?? []), c]);
  }
  const rows = [...byRow.values()];
  const out: Change[][] = [];
  for (let i = 0; i < rows.length; i += PUSH_BATCH) out.push(rows.slice(i, i + PUSH_BATCH).flat());
  return out.length > 0 ? out : [[]];
}

export async function syncOnce(local: SyncLocal, remote: SyncRemote, account: string): Promise<SyncResult> {
  const preparation = await local.prepare(account);
  const touched: Touched = new Map();
  let since = await local.cursor();
  let pulled = 0;
  let pushed = 0;

  const addTouched = (more: Touched) => {
    for (const [entity, ids] of more) touched.set(entity, new Set([...(touched.get(entity) ?? []), ...ids]));
  };

  /** Applies a response and moves the cursor past it. */
  const take = async (response: SyncResponse) => {
    if (response.skipped > 0) console.error(`[sync] The server skipped ${response.skipped} malformed rows`);
    // Pulled values are compared field by field with what's here (unpushed edits win when newer).
    if (response.changes.length > 0) {
      addTouched(await local.apply(response.changes));
      await local.observe(latest(response.changes));
    }
    since = response.version;
    await local.setCursor(since);
    pulled += response.changes.length;
  };

  for (const batch of batches(await local.pending())) {
    let response: SyncResponse;
    try {
      response = await remote.sync(since, toPushRows(batch));
    } catch (e) {
      if (!(e instanceof ProRequiredError) || batch.length === 0) throw e;
      // A lapsed plan still gets its own data: pull without pushing; the edits wait here.
      await take(await remote.sync(since, []));
      return { pulled, pushed, touched, preparation, refused: true };
    }
    await take(response);
    await local.markPushed(batch);
    pushed += batch.length;
  }
  // New labels from elsewhere may repeat ones made here; merging logs changes for the next round.
  if (touched.has('label')) addTouched(await local.mergeDuplicates());
  return { pulled, pushed, touched, preparation, refused: false };
}
