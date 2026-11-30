import { describe, expect, it } from 'vitest';
import { fromLegacy, migrateIntegrations } from './migrate';

const legacy = {
  connected: true,
  email: '  Me@iCloud.com ',
  password: 'abcd-efgh',
  calendars: [
    { id: 'c1', name: 'Home', href: '/cal/home/', color: '#ff0000' },
    { id: 'c2', name: 'Work', href: '/cal/work/', color: '#00ff00' },
  ],
  disabledIds: ['c2'],
};

describe('integrations: v1 → v2 migration', () => {
  it('turns the flat Apple fields into one account and keeps the password aside', () => {
    expect(fromLegacy(legacy)).toEqual({
      state: {
        accounts: [
          {
            id: 'apple:me@icloud.com',
            provider: 'apple',
            label: 'Me@iCloud.com',
            status: 'ok',
            error: null,
            calendars: [
              { id: '/cal/home/', name: 'Home', color: '#ff0000', enabled: true },
              { id: '/cal/work/', name: 'Work', color: '#00ff00', enabled: false },
            ],
          },
        ],
        months: {},
      },
      legacySecret: { email: 'Me@iCloud.com', password: 'abcd-efgh' },
    });
  });

  it('has no secret to move when no password was stored', () => {
    const { password: _password, ...noPassword } = legacy;
    const result = fromLegacy(noPassword);
    expect(result.legacySecret).toBeNull();
    expect(result.state.accounts).toHaveLength(1);
  });

  it('defaults missing calendars and disabled ids', () => {
    const result = fromLegacy({ connected: true, email: 'a@b.c' });
    expect(result.state.accounts[0].calendars).toEqual([]);
  });

  it('starts empty when nothing was connected', () => {
    const empty = { state: { accounts: [], months: {} }, legacySecret: null };
    expect(fromLegacy({})).toEqual(empty);
    expect(fromLegacy({ ...legacy, connected: false })).toEqual(empty);
    expect(fromLegacy({ connected: true })).toEqual(empty);
  });

  it('migrates versions 0 and 1, and passes version 2 through untouched', () => {
    expect(migrateIntegrations(legacy, 0).state.accounts).toHaveLength(1);
    expect(migrateIntegrations(legacy, 1).state.accounts).toHaveLength(1);
    const current = { accounts: [], months: { 'apple:x|2026-11': { at: 1, events: [] } } };
    const result = migrateIntegrations(current, 2);
    expect(result.state).toBe(current);
    expect(result.legacySecret).toBeNull();
  });
});
