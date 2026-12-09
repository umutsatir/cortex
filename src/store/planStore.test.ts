import { beforeEach, describe, expect, it, vi } from 'vitest';

const { items } = vi.hoisted(() => {
  const items = new Map<string, string>();
  const localStorage = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    removeItem: (k: string) => void items.delete(k),
  };
  Object.defineProperty(globalThis, 'window', { value: { localStorage }, configurable: true });
  return { items };
});

import { canUseNow, usePlanStore } from './planStore';
import { FREE } from '../lib/plans';

beforeEach(() => {
  items.clear();
  usePlanStore.setState({ entitlement: FREE });
});

describe('planStore', () => {
  it('starts free, so paid features stay closed without an account', () => {
    expect(usePlanStore.getState().entitlement).toEqual(FREE);
    expect(canUseNow('sync')).toBe(false);
  });

  it('opens paid features while the plan is paid for', () => {
    usePlanStore.getState().setEntitlement({ plan: 'pro', paidUntil: '2999-01-01' });
    expect(canUseNow('sync')).toBe(true);
  });

  it('loads a malformed saved plan as free', async () => {
    items.set('cortex-plan', JSON.stringify({ state: { entitlement: { plan: 'pro' } }, version: 1 }));
    await usePlanStore.persist.rehydrate();
    expect(usePlanStore.getState().entitlement).toEqual(FREE);
  });

  it('loads a saved paid plan', async () => {
    const pro = { plan: 'pro', paidUntil: '2999-01-01' };
    items.set('cortex-plan', JSON.stringify({ state: { entitlement: pro }, version: 1 }));
    await usePlanStore.persist.rehydrate();
    expect(usePlanStore.getState().entitlement).toEqual(pro);
  });
});
