// Free and paid plans. Free is the whole app on one device, forever; a paid plan only adds
// features that need our servers (sync first). Nothing here locks, hides or deletes local data:
// when a plan ends, the paid features stop and everything else keeps working.
//
// The checks here are for the UI. The server enforces the plan for anything it serves (sync
// refuses an account without an active plan), so a patched client gains nothing.
import { addDays, format, parseISO } from 'date-fns';

export type Plan = 'free' | 'pro';

/** Plans from lowest to highest; a feature is open to its plan and every one after it. */
const PLAN_ORDER: Plan[] = ['free', 'pro'];

/**
 * Every paid feature, with the plan it needs. Add new ones here; the label and pitch are
 * i18n keys shown in Settings › Plan and on locked controls.
 */
export const PAID_FEATURES = {
  sync: { plan: 'pro', label: 'Sync', pitch: 'Your tasks, labels and settings on every device.' },
} as const satisfies Record<string, { plan: Plan; label: string; pitch: string }>;

export type PaidFeature = keyof typeof PAID_FEATURES;

/**
 * What the account server last told us. Kept on this device only (never synced), so the app
 * knows the plan offline and on launch before any network call.
 */
export interface Entitlement {
  plan: Plan;
  /** End of the paid period, "yyyy-MM-dd"; null for free. */
  paidUntil: string | null;
}

export const FREE: Entitlement = { plan: 'free', paidUntil: null };

/**
 * Days a paid plan stays on after `paidUntil` without hearing from the server: a renewal
 * we haven't seen yet (offline, server down) mustn't switch sync off.
 */
export const GRACE_DAYS = 14;

/** The plan in effect on `today` ("yyyy-MM-dd"). */
export function activePlan(ent: Entitlement, today: string): Plan {
  if (ent.plan === 'free' || !ent.paidUntil) return 'free';
  const lastDay = format(addDays(parseISO(ent.paidUntil), GRACE_DAYS), 'yyyy-MM-dd');
  return today <= lastDay ? ent.plan : 'free';
}

export function planIncludes(plan: Plan, feature: PaidFeature): boolean {
  return PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(PAID_FEATURES[feature].plan);
}

export function canUse(ent: Entitlement, feature: PaidFeature, today: string): boolean {
  return planIncludes(activePlan(ent, today), feature);
}

/** Reads a saved entitlement; anything malformed (older or tampered data) counts as free. */
export function parseEntitlement(value: unknown): Entitlement {
  if (typeof value !== 'object' || value === null) return FREE;
  const { plan, paidUntil } = value as Record<string, unknown>;
  if (!PLAN_ORDER.includes(plan as Plan) || plan === 'free') return FREE;
  if (typeof paidUntil !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(paidUntil)) return FREE;
  return { plan: plan as Plan, paidUntil };
}
