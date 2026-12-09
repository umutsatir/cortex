import { describe, expect, it } from 'vitest';
import { derivedId } from './ids';

describe('derivedId', () => {
  it('is a UUID that depends only on its parts', () => {
    const id = derivedId('task-1', 'next');
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(derivedId('task-1', 'next')).toBe(id);
  });

  it('differs for different parts, including how they are split', () => {
    const ids = [derivedId('task-1', 'next'), derivedId('task-2', 'next'), derivedId('task-1n', 'ext')];
    expect(new Set(ids).size).toBe(3);
  });
});
