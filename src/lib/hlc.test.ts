import { describe, expect, it } from 'vitest';
import { decodeHlc, encodeHlc, newHlcNode, receiveHlc, tickHlc, type Hlc } from './hlc';

const at = (ms: number, counter = 0, node = 'aaaa'): Hlc => ({ ms, counter, node });

describe('hlc', () => {
  it('encodes so that string order is time order', () => {
    const a = encodeHlc(at(999, 12));
    const b = encodeHlc(at(1000, 0));
    const c = encodeHlc(at(1000, 1));
    expect([c, b, a].sort()).toEqual([a, b, c]);
    expect(decodeHlc(c)).toEqual(at(1000, 1));
  });

  it('tick follows the wall clock, and counts when it stands still or goes back', () => {
    expect(tickHlc(at(100, 3), 200)).toEqual(at(200, 0));
    expect(tickHlc(at(100, 3), 100)).toEqual(at(100, 4));
    expect(tickHlc(at(100, 3), 50)).toEqual(at(100, 4));
  });

  it('receive moves past both clocks and keeps the own device id', () => {
    expect(receiveHlc(at(100, 1), at(100, 5, 'bbbb'), 50)).toEqual(at(100, 6));
    expect(receiveHlc(at(100, 1), at(90, 5, 'bbbb'), 50)).toEqual(at(100, 2));
    expect(receiveHlc(at(90, 1), at(100, 5, 'bbbb'), 50)).toEqual(at(100, 6));
    expect(receiveHlc(at(90, 1), at(100, 5, 'bbbb'), 300)).toEqual(at(300, 0));
  });

  it('device ids are hex', () => {
    expect(newHlcNode()).toMatch(/^[0-9a-f]{16}$/);
  });
});
