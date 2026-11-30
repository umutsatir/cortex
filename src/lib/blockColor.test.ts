import { describe, expect, it } from 'vitest';
import { getBlockColor } from './blockColor';

describe('getBlockColor', () => {
  it('mixes a label color into the surface', () => {
    expect(getBlockColor('#10B981')).toEqual({
      bg: 'color-mix(in srgb, #10B981 14%, var(--surface))',
      border: 'color-mix(in srgb, #10B981 45%, var(--surface))',
      text: 'var(--ink)',
      meta: 'color-mix(in srgb, #10B981 75%, var(--ink))',
    });
  });

  it('falls back to the same accent colors without a label', () => {
    const accent = getBlockColor(null);
    expect(getBlockColor()).toEqual(accent);
    expect(getBlockColor('')).toEqual(accent);
    expect(accent).toEqual({
      bg: 'var(--accent-soft)',
      border: 'var(--accent-line)',
      text: 'var(--ink)',
      meta: 'var(--accent-hover)',
    });
  });
});
