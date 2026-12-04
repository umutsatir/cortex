// macOS notifications: asks for permission the first time one is sent, then remembers the answer.
import { isPermissionGranted, requestPermission, sendNotification } from '@tauri-apps/plugin-notification';

let permission: Promise<boolean> | null = null;

async function ask(): Promise<boolean> {
  if (await isPermissionGranted()) return true;
  return (await requestPermission()) === 'granted';
}

/** Shows a notification; resolves false when notifications aren't allowed. */
export async function notify(title: string, body: string): Promise<boolean> {
  permission ??= ask();
  if (!(await permission)) return false;
  sendNotification({ title, body });
  return true;
}

/** Forgets the remembered answer (tests). */
export function resetNotifyPermission() {
  permission = null;
}
