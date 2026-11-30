// Tauri injects `__TAURI_INTERNALS__` into its webview; in a plain browser (vite dev, tests)
// it is missing, so native calls (SQLite, tray, notifications, windows) must be skipped.
declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export const isTauri = typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
