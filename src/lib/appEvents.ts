// App-wide window events: toasts, toolbars and shortcuts open panels owned by components
// elsewhere in the tree without importing them. No React or store imports.

export const OPEN_SETTINGS_EVENT = 'cortex:open-settings';
export const OPEN_STATS_EVENT = 'cortex:open-stats';
export const OPEN_WEEKLY_REVIEW_EVENT = 'cortex:open-weekly-review';

/** Opens Settings on a section, e.g. from a toast. */
export function openSettings(section?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT, { detail: { section } }));
}

/** Opens the stats dialog (rendered by AppShell). */
export function openStats() {
  window.dispatchEvent(new Event(OPEN_STATS_EVENT));
}

/** Opens the weekly review on a week (its first day), or on the current week. */
export function openWeeklyReview(week?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_WEEKLY_REVIEW_EVENT, { detail: { week } }));
}
