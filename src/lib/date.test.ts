import { afterEach, describe, expect, it, vi } from 'vitest';
import { toYmd, todayYmd } from './date';
import { pinNow } from '../test/stores';

describe('toYmd', () => {
  it('formats a local date as yyyy-MM-dd', () => {
    expect(toYmd(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toYmd(new Date(2026, 10, 26, 23, 59))).toBe('2026-11-26');
  });
});

describe('todayYmd', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is today's local date (late UTC evening is already tomorrow in Berlin)", () => {
    pinNow(new Date('2026-11-26T23:30:00.000Z'));
    expect(todayYmd()).toBe('2026-11-27');
  });
});
