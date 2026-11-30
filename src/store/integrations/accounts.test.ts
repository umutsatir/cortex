import { describe, expect, it } from 'vitest';
import { errText, failureStatus, toCalendars } from './accounts';

describe('account helpers', () => {
  it('strips "Error:" and the auth marker from command errors', () => {
    expect(errText(new Error('boom'))).toBe('boom');
    expect(errText('AUTH: sign in again')).toBe('sign in again');
  });

  it('asks for a new sign-in only on auth errors', () => {
    expect(failureStatus('AUTH: expired')).toEqual({ status: 'needs_reauth', error: 'expired' });
    expect(failureStatus('timeout')).toEqual({ status: 'error', error: 'timeout' });
  });

  it('keeps colour and on/off of known calendars and fills gaps from the palette', () => {
    const raw = [
      { id: 'a', name: 'A', color: '#111111' },
      { id: 'b', name: 'B', color: '' },
      { id: 'c', name: 'C', color: '#333333', selected: false },
    ];
    const previous = [{ id: 'a', name: 'Old A', color: '#999999', enabled: false }];
    expect(toCalendars(raw, previous, (c) => c.selected !== false)).toEqual([
      { id: 'a', name: 'A', color: '#999999', enabled: false },
      { id: 'b', name: 'B', color: '#3b82f6', enabled: true },
      { id: 'c', name: 'C', color: '#333333', enabled: false },
    ]);
  });

  it('enables new calendars by default', () => {
    expect(toCalendars([{ id: 'x', name: 'X', color: '#000000' }])[0].enabled).toBe(true);
  });
});
