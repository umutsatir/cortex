// App-wide window events: toasts, toolbars and shortcuts open panels owned by components
// elsewhere in the tree without importing them. No React or store imports.

export const OPEN_SETTINGS_EVENT = 'cortex:open-settings';
export const OPEN_STATS_EVENT = 'cortex:open-stats';

/** Opens Settings on a section, e.g. from a toast. */
export function openSettings(section?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT, { detail: { section } }));
}

/** Opens the stats dialog (rendered by AppShell). */
export function openStats() {
  window.dispatchEvent(new Event(OPEN_STATS_EVENT));
}
