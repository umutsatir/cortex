// The shape sync data has on the server: one row per task, label, step or setting, with
// per-field clocks kept sparse (`base_hlc` for every field not in `clocks`). Locally changes
// are per field; these turn one into the other.
import type { Change, Entity } from './changeLog';

/** A row to push: the fields this device changed and when. */
export interface PushRow {
  entity: Entity;
  id: string;
  fields: Record<string, unknown>;
  clocks: Record<string, string>;
}

/** A row as the server returns it (its table's columns plus `id`, `base_hlc` and `clocks`). */
export type PulledRow = Record<string, unknown> & { id: string; base_hlc: string; clocks: Record<string, string> };

/** Columns Postgres returns as timestamps ("…+00:00"); the app stores ISO strings ("…Z"). */
const TIMESTAMPS = new Set(['created_at', 'completed_at', 'deleted_at']);

const normalize = (field: string, value: unknown) =>
  TIMESTAMPS.has(field) && typeof value === 'string' ? new Date(value).toISOString() : value;

/** Groups pending field changes into one row each, for the server. */
export function toPushRows(changes: Change[]): PushRow[] {
  const rows = new Map<string, PushRow>();
  for (const c of changes) {
    const key = `${c.entity}|${c.rowId}`;
    const row = rows.get(key) ?? { entity: c.entity, id: c.rowId, fields: {}, clocks: {} };
    row.fields[c.field] = c.value;
    row.clocks[c.field] = c.hlc;
    rows.set(key, row);
  }
  return [...rows.values()];
}

/** Spreads pulled rows back into field changes, each with its own clock. */
export function fromPulledRows(entity: Entity, rows: PulledRow[]): Change[] {
  return rows.flatMap(({ id, base_hlc, clocks, ...fields }) => {
    const hlc = (field: string) => clocks[field] ?? base_hlc;
    // A deleted row comes back with its values cleared; only the delete itself matters.
    if (fields.deleted_at != null) {
      return [
        {
          entity,
          rowId: id,
          field: 'deleted_at',
          value: normalize('deleted_at', fields.deleted_at),
          hlc: hlc('deleted_at'),
        },
      ];
    }
    return Object.entries(fields).map(([field, value]) => ({
      entity,
      rowId: id,
      field,
      value: normalize(field, value),
      hlc: hlc(field),
    }));
  });
}
