import { describe, expect, it } from 'vitest';
import { canCheck, canInstall } from './updateStatus';

describe('update status guards', () => {
  it('checks only while nothing is on offer or running', () => {
    expect(canCheck('idle')).toBe(true);
    for (const s of ['available', 'downloading', 'done'] as const) expect(canCheck(s)).toBe(false);
  });

  it('installs only from the offer, not while downloading or after it', () => {
    expect(canInstall('available')).toBe(true);
    for (const s of ['idle', 'downloading', 'done'] as const) expect(canInstall(s)).toBe(false);
  });
});
