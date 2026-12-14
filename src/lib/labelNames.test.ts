import { describe, expect, it } from 'vitest';
import { findLabelByName, labelKey, labelSlug, sameLabelName } from './labelNames';

describe('labelSlug', () => {
  it('lower-cases and turns spaces into dashes', () => {
    expect(labelSlug('  Deep   work ')).toBe('deep-work');
  });

  it('keeps an English capital I as "i"', () => {
    expect(labelSlug('Inbox')).toBe('inbox');
    expect(labelSlug('IELTS')).toBe('ielts');
  });

  it('keeps Turkish letters', () => {
    expect(labelSlug('İş')).toBe('iş');
    expect(labelSlug('Çalışma')).toBe('çalışma');
  });
});

describe('sameLabelName', () => {
  it('ignores case, spacing and dashes', () => {
    expect(sameLabelName('Work', 'work')).toBe(true);
    expect(sameLabelName('Deep work', 'deep-work')).toBe(true);
  });

  it('matches names with I whichever way they were typed', () => {
    expect(sameLabelName('Inbox', 'inbox')).toBe(true);
    expect(sameLabelName('Ideas', 'ıdeas')).toBe(true);
    expect(sameLabelName('Iş', 'iş')).toBe(true);
    expect(sameLabelName('İş', 'iş')).toBe(true);
  });

  it('tells different names apart', () => {
    expect(sameLabelName('Work', 'Works')).toBe(false);
    expect(labelKey('Home')).not.toBe(labelKey('School'));
  });
});

describe('findLabelByName', () => {
  const labels = [
    { id: 'a', name: 'work' },
    { id: 'b', name: 'Work' },
    { id: 'c', name: 'Deep work' },
  ];

  it('prefers the exact spelling when names differ only in case', () => {
    expect(findLabelByName(labels, 'Work')?.id).toBe('b');
    expect(findLabelByName(labels, 'work')?.id).toBe('a');
  });

  it('falls back to the first loose match, and finds slugs', () => {
    expect(findLabelByName(labels, 'WORK')?.id).toBe('a');
    expect(findLabelByName(labels, 'deep-work')?.id).toBe('c');
    expect(findLabelByName(labels, 'home')).toBeNull();
  });
});
