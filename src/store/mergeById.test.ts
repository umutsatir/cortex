import { describe, expect, it } from 'vitest';
import { keepSelection, mergeById } from './mergeById';

const a = { id: 'a', v: 1 };
const b = { id: 'b', v: 1 };
const c = { id: 'c', v: 1 };

describe('mergeById', () => {
  it('replaces changed records in place, drops deleted ones and adds new ones', () => {
    const next = mergeById([a, b, c], new Set(['b', 'c', 'd']), [
      { id: 'b', v: 2 },
      { id: 'd', v: 1 },
    ]);
    expect(next).toEqual([a, { id: 'b', v: 2 }, { id: 'd', v: 1 }]);
  });

  it('leaves records it wasn’t asked about alone, even if storage lacks them (unsaved yet)', () => {
    expect(mergeById([a, b], new Set(['b']), [{ id: 'b', v: 2 }])).toEqual([a, { id: 'b', v: 2 }]);
  });
});

describe('keepSelection', () => {
  it('clears the selection only when that record was deleted elsewhere', () => {
    expect(keepSelection('b', new Set(['b']), [])).toBeNull();
    expect(keepSelection('b', new Set(['b']), [b])).toBe('b');
    expect(keepSelection('a', new Set(['b']), [])).toBe('a');
    expect(keepSelection(null, new Set(['b']), [])).toBeNull();
  });
});
