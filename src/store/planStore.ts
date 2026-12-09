import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { canUse, FREE, parseEntitlement, type Entitlement, type PaidFeature } from '../lib/plans';
import { todayYmd } from '../lib/date';

interface PlanStore {
  /** Last plan the account server confirmed; free until an account says otherwise. */
  entitlement: Entitlement;
  setEntitlement: (value: unknown) => void;
}

// Device-only on purpose: the plan belongs to the account and comes from the server, so it is
// never written to the settings table or the change log.
export const usePlanStore = create<PlanStore>()(
  persist(
    (set) => ({
      entitlement: FREE,
      setEntitlement: (value) => set({ entitlement: parseEntitlement(value) }),
    }),
    {
      name: 'cortex-plan',
      version: 1,
      partialize: (s) => ({ entitlement: s.entitlement }),
      merge: (saved, current) => ({
        ...current,
        entitlement: parseEntitlement((saved as Partial<PlanStore> | undefined)?.entitlement),
      }),
    },
  ),
);

/** For actions and non-React code; components use `usePaidFeature`. */
export function canUseNow(feature: PaidFeature): boolean {
  return canUse(usePlanStore.getState().entitlement, feature, todayYmd());
}
