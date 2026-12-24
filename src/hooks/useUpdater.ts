import { useEffect, useRef, useState } from 'react';
import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { canCheck, canInstall, type UpdateStatus } from '../lib/updateStatus';
import { toast } from '../store/toastStore';
import { useT } from './useT';

export type { UpdateStatus };

export function useUpdater() {
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useState(0);
  const checking = useRef(false);
  const t = useT();
  // The focus listener below is set up once, so it reads the status through a ref: reading
  // `status` there would always see the first render's "idle".
  const statusRef = useRef<UpdateStatus>('idle');

  function go(next: UpdateStatus) {
    statusRef.current = next;
    setStatus(next);
  }

  function runCheck() {
    if (checking.current || !canCheck(statusRef.current)) return;
    checking.current = true;
    check()
      .then((u) => {
        // The install may have started while this was running.
        if (u && canCheck(statusRef.current)) {
          setUpdate(u);
          go('available');
        }
      })
      // Retried on the next focus; logged so a broken update endpoint doesn't go unnoticed.
      .catch((e: unknown) => {
        console.error('Background update check failed:', e);
      })
      .finally(() => {
        checking.current = false;
      });
  }

  useEffect(() => {
    runCheck();

    function onResume() {
      if (document.visibilityState === 'visible') runCheck();
    }
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', runCheck);
    return () => {
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', runCheck);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function install() {
    if (!update || !canInstall(statusRef.current)) return;
    go('downloading');
    setProgress(0);
    let downloaded = 0;
    let total = 0;
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
          total = event.data.contentLength ?? 0;
        }
        if (event.event === 'Progress') {
          downloaded += event.data.chunkLength;
          setProgress(total ? Math.round((downloaded / total) * 100) : 0);
        }
        if (event.event === 'Finished') {
          go('done');
        }
      });
      await relaunch();
    } catch (e) {
      console.error('Update install failed:', e);
      toast(t('Update failed. Try again.'));
      go('available');
    }
  }

  return { status, update, progress, install };
}
