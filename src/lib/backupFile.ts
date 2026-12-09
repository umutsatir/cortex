// Saving and opening backup files: the system file dialogs in the app (see `backup.rs`), a
// download and a file picker in the browser (vite dev).
import { invoke } from '@tauri-apps/api/core';
import { getVersion } from '@tauri-apps/api/app';
import { isTauri } from './platform';

/** Asks where to save `text` and writes it; false when the user cancels. */
export async function saveTextFile(fileName: string, text: string): Promise<boolean> {
  if (isTauri) return invoke<boolean>('backup_save', { fileName, contents: text });
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName });
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

/** Asks for a JSON file and returns its text; null when the user cancels. */
export async function openTextFile(): Promise<string | null> {
  if (isTauri) return invoke<string | null>('backup_open');
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) file.text().then(resolve, reject);
      else resolve(null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

/** The running version, written into backups. */
export const appVersion = (): Promise<string> => (isTauri ? getVersion() : Promise.resolve('dev'));
