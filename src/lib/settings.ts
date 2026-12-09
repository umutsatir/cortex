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

const oneOf =
  (...values: unknown[]) =>
  (v: unknown) =>
    values.includes(v);
const minutesOfDay = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 24 * 60;

/**
 * The values each synced setting may take, beyond its type: another device (or a backup file)
 * could send any JSON, and the app assumes these. Settings without a rule only need the type.
 */
const ALLOWED: Partial<Record<SyncedSetting, (v: unknown) => boolean>> = {
  language: oneOf('en', 'tr'),
  weekStartsOn: oneOf(0, 1),
  defaultView: oneOf('main', 'month', 'today'),
  timeFormat: oneOf('12h', '24h'),
  dateFormat: oneOf('MM/dd/yyyy', 'dd/MM/yyyy', 'yyyy-MM-dd'),
  workStart: minutesOfDay,
  workEnd: minutesOfDay,
  breakMinutes: (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 240,
  weeklyReviewHour: (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 23,
  matrixScope: oneOf('today', 'week', 'all'),
  hiddenSuggestions: (v) => Array.isArray(v) && v.length <= 1000 && v.every((id) => typeof id === 'string'),
};

/** Whether `value` is one `key` may take (its type is checked separately). */
export const isAllowedSetting = (key: string, value: unknown) => ALLOWED[key as SyncedSetting]?.(value) ?? true;

/**
 * The stored values of `keys` that have the type of the value in `current` and a value the
 * setting allows. Rows for other keys, broken JSON, other types and unknown values (an older
 * or newer app, another device or a backup wrote them) are left out, so those settings keep
 * their current value.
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
      // Another device or a backup may have written it: the type and the allowed values both count.
      if (sameType(parsed, current[key as K]) && isAllowedSetting(key, parsed)) out[key as K] = parsed as T[K];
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
