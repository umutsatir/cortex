import { useState } from 'react';
import { authErrorMessage } from '../lib/account';
import { toast } from '../store/toastStore';
import { useT } from './useT';

/** Runs account steps one at a time; a failure is logged and shown in words the user can act on. */
export function useAccountAction() {
  const t = useT();
  const [busy, setBusy] = useState<string | null>(null);

  /** Runs `work` as `name` (which button shows progress); resolves true when it succeeded. */
  const run = async (name: string, work: () => Promise<void>): Promise<boolean> => {
    setBusy(name);
    try {
      await work();
      return true;
    } catch (e) {
      console.error(`[account] ${name} failed`, e);
      toast(t(authErrorMessage(e)));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return { busy, run };
}
