import { describe, expect, it } from 'vitest';
import { taskIdFromDragId } from './dragId';

describe('taskIdFromDragId', () => {
  it('strips the timebox and Eisenhower prefixes', () => {
    expect(taskIdFromDragId('tb::abc')).toBe('abc');
    expect(taskIdFromDragId('eis::abc')).toBe('abc');
    expect(taskIdFromDragId('abc')).toBe('abc');
  });
});
