import { useCallback, useState } from 'react';
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

export type UpdateCheckStatus = 'idle' | 'checking' | 'available' | 'none' | 'installing';

/** Manual "Check for updates" / "Install update" flow for the Settings update section. */
export function useUpdateCheck() {
  const [status, setStatus] = useState<UpdateCheckStatus>('idle');
  const [version, setVersion] = useState<string | null>(null);

  const checkForUpdate = useCallback(async () => {
    setStatus('checking');
    try {
      const u = await check();
      if (u) {
        setVersion(u.version);
        setStatus('available');
      } else {
        setStatus('none');
      }
    } catch (e) {
      console.error('Update check failed:', e);
      setStatus('none');
    }
  }, []);

  const installUpdate = useCallback(async () => {
    setStatus('installing');
    try {
      const u = await check();
      if (u) {
        await u.downloadAndInstall();
        await relaunch();
      }
    } catch (e) {
      console.error('Update install failed:', e);
      setStatus('available');
    }
  }, []);

  return { status, version, checkForUpdate, installUpdate };
}

export type UpdateCheck = ReturnType<typeof useUpdateCheck>;
