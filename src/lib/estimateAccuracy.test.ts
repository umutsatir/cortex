import { describe, expect, it } from 'vitest';
import { accuracyHint, formatAccuracy } from './estimateAccuracy';

describe('formatAccuracy', () => {
  it('shows one decimal and a ×, or a dash without data', () => {
    expect(formatAccuracy(1.234)).toBe('1.2×');
    expect(formatAccuracy(0.8)).toBe('0.8×');
    expect(formatAccuracy(null)).toBe('—');
  });
});

describe('accuracyHint', () => {
  it('asks for data first', () => {
    expect(accuracyHint(null)).toBe('Finish a few timeboxed tasks to see this');
  });

  it('calls estimates on point within 0.85–1.15 (inclusive)', () => {
    expect(accuracyHint(1)).toBe('Your estimates are on point');
    expect(accuracyHint(1.15)).toBe('Your estimates are on point');
    expect(accuracyHint(0.85)).toBe('Your estimates are on point');
  });

  it('says tasks run long or short outside that band', () => {
    expect(accuracyHint(1.16)).toBe('Tasks take longer than planned');
    expect(accuracyHint(0.84)).toBe('Tasks finish faster than planned');
  });
});
