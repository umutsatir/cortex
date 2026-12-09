import { describe, expect, it } from 'vitest';
import { activePlan, canUse, FREE, GRACE_DAYS, parseEntitlement, planIncludes, type Entitlement } from './plans';

const pro: Entitlement = { plan: 'pro', paidUntil: '2026-03-31' };

describe('activePlan', () => {
  it('is free without a paid plan', () => {
    expect(activePlan(FREE, '2026-03-01')).toBe('free');
    expect(activePlan({ plan: 'pro', paidUntil: null }, '2026-03-01')).toBe('free');
  });

  it('keeps a paid plan through its period and the grace days after', () => {
    expect(activePlan(pro, '2026-03-31')).toBe('pro');
    expect(GRACE_DAYS).toBe(14);
    expect(activePlan(pro, '2026-04-14')).toBe('pro');
    expect(activePlan(pro, '2026-04-15')).toBe('free');
  });
});

describe('canUse', () => {
  it('opens paid features only on a plan that includes them', () => {
    expect(planIncludes('free', 'sync')).toBe(false);
    expect(planIncludes('pro', 'sync')).toBe(true);
    expect(canUse(FREE, 'sync', '2026-03-01')).toBe(false);
    expect(canUse(pro, 'sync', '2026-03-01')).toBe(true);
    expect(canUse(pro, 'sync', '2026-06-01')).toBe(false);
  });
});

describe('parseEntitlement', () => {
  it('reads a valid paid entitlement', () => {
    expect(parseEntitlement(pro)).toEqual(pro);
  });

  it('treats anything malformed as free', () => {
    expect(parseEntitlement(undefined)).toEqual(FREE);
    expect(parseEntitlement('pro')).toEqual(FREE);
    expect(parseEntitlement({ plan: 'gold', paidUntil: '2026-03-31' })).toEqual(FREE);
    expect(parseEntitlement({ plan: 'pro' })).toEqual(FREE);
    expect(parseEntitlement({ plan: 'pro', paidUntil: 'soon' })).toEqual(FREE);
    expect(parseEntitlement({ plan: 'free', paidUntil: '2026-03-31' })).toEqual(FREE);
  });
});
