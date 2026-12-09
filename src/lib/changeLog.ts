// The record of local changes a sync pushes: for every field of every task, label and
// synced setting, its latest value and the HLC time it was written. A later write to the
// same field replaces the entry, so only the newest value is pushed. Pulled changes will
// be compared against these times (last writer wins, per field).

export type Entity = 'task' | 'subtask' | 'label' | 'setting';

export interface Change {
  entity: Entity;
  rowId: string;
  field: string;
  value: unknown;
  hlc: string;
}

export interface ChangeLog {
  /** Stamps every field in `fields` with one new HLC time and marks them to be pushed. */
  record: (entity: Entity, rowId: string, fields: Record<string, unknown>) => Promise<void>;
  /** Changes not pushed yet, oldest first. */
  pending: () => Promise<Change[]>;
  /** Marks `changes` pushed, except fields written again since. */
  markPushed: (changes: Change[]) => Promise<void>;
  /** Moves the clock past a time seen from another device, so later local writes beat it. */
  observe: (hlc: string) => Promise<void>;
}

/** For storage that never syncs (memory in the browser and tests). */
export const noChangeLog: ChangeLog = {
  record: async () => {},
  pending: async () => [],
  markPushed: async () => {},
  observe: async () => {},
};
