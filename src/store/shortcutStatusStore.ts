import { create } from 'zustand';

/** Whether the global quick-add shortcut in settings is actually active (not persisted). */
export const useShortcutStatus = create<{ error: 'taken' | 'invalid' | null }>(() => ({ error: null }));
