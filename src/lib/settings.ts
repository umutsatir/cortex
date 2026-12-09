// Which settings follow the account to every device, and how their stored values are read.
// The rest stay on this device: notifications, the menu bar item, the global shortcut and
// what was dismissed or shown here (see `store/generalStore.ts`).

export const SYNCED_SETTINGS = [
  'language',
  'weekStartsOn',
  'defaultView',
  'timeFormat',
  'dateFormat',
  'workStart',
  'workEnd',
  'breakMinutes',
  'warmUp',
  'weeklyReview',
  'weeklyReviewHour',
  'matrixScope',
  'hiddenSuggestions',
] as const;

export type SyncedSetting = (typeof SYNCED_SETTINGS)[number];

/** A stored setting: its key and its value as JSON. */
export interface SettingRow {
  key: string;
  value: string;
}

const sameType = (a: unknown, b: unknown) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);

/**
 * The stored values of `keys` that have the type of the value in `current`. Rows for other
 * keys, broken JSON and values of another type (an older or newer app wrote them) are left
 * out, so those settings keep their current value.
 */
export function readSettings<T, K extends keyof T & string>(
  rows: SettingRow[],
  keys: readonly K[],
  current: T,
): Partial<Pick<T, K>> {
  const out: Partial<Pick<T, K>> = {};
  for (const { key, value } of rows) {
    if (!keys.includes(key as K)) continue;
    try {
      const parsed: unknown = JSON.parse(value);
      // Only the type is checked, not enum members (language, view, formats): only Cortex writes this table.
      if (sameType(parsed, current[key as K])) out[key as K] = parsed as T[K];
      else console.error(`[settings] Ignoring ${key}: unexpected value`, value);
    } catch (e) {
      console.error(`[settings] Ignoring ${key}: unreadable value`, e);
    }
  }
  return out;
}

/** The `keys` whose value differs between `prev` and `next`, with the new value. */
export function changedSettings<T, K extends keyof T>(keys: readonly K[], prev: T, next: T): [K, T[K]][] {
  return keys.filter((k) => prev[k] !== next[k]).map((k) => [k, next[k]]);
}
