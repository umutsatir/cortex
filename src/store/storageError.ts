import { translate } from '../i18n';
import { toast, useToastStore } from './toastStore';
import { useGeneralStore } from './generalStore';

export const SAVE_FAILED = 'Couldn’t save your change. It may be gone after Cortex restarts.';

/** Logs a storage failure and tells the user once, without throwing into the UI. */
export function reportStorageError(message: string, error: unknown) {
  console.error(`[storage] ${message}`, error);
  const text = translate(message, useGeneralStore.getState().language);
  // A failing database fails every write; one toast on screen is enough.
  if (!useToastStore.getState().toasts.some((t) => t.text === text)) toast(text);
}
