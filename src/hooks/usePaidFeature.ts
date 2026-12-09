import { canUse, type PaidFeature } from '../lib/plans';
import { usePlanStore } from '../store/planStore';
import { useTaskStore } from '../store/taskStore';

/** Whether the current plan includes `feature`; re-checks when the plan or the day changes. */
export function usePaidFeature(feature: PaidFeature): boolean {
  const entitlement = usePlanStore((s) => s.entitlement);
  const today = useTaskStore((s) => s.today);
  return canUse(entitlement, feature, today);
}
