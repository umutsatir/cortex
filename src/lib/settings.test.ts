import { describe, expect, it, vi } from 'vitest';
import { changedSettings, isAllowedSetting, readSettings } from './settings';

const keys = ['language', 'workStart', 'hiddenSuggestions'] as const;
const current = { language: 'en', workStart: 540, hiddenSuggestions: [] as string[] };
const row = (key: string, value: unknown) => ({ key, value: JSON.stringify(value) });

describe('readSettings', () => {
  it('reads stored values of known keys', () => {
    const rows = [row('language', 'tr'), row('hiddenSuggestions', ['a']), row('other', 1)];
    expect(readSettings(rows, keys, current)).toEqual({ language: 'tr', hiddenSuggestions: ['a'] });
  });

  it('leaves out values of another type and broken JSON', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {}); // expected logs
    const rows = [row('language', 5), row('hiddenSuggestions', 'a'), { key: 'workStart', value: '{' }];
    expect(readSettings(rows, keys, current)).toEqual({});
    expect(error).toHaveBeenCalledTimes(3);
    error.mockRestore();
  });

  it('leaves out values the setting doesn’t allow, from another device or a backup', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {}); // expected logs
    const rows = [row('language', 'xx'), row('workStart', 99_999), row('hiddenSuggestions', [1])];
    expect(readSettings(rows, keys, current)).toEqual({});
    expect(isAllowedSetting('dateFormat', 'dd/MM/yyyy')).toBe(true);
    expect(isAllowedSetting('weekStartsOn', 3)).toBe(false);
    expect(isAllowedSetting('weeklyReviewHour', 19.5)).toBe(false);
    error.mockRestore();
  });
});

describe('changedSettings', () => {
  it('lists only the keys whose value changed', () => {
    expect(changedSettings(keys, current, { ...current, workStart: 600 })).toEqual([['workStart', 600]]);
    expect(changedSettings(keys, current, current)).toEqual([]);
  });
});
