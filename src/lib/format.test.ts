import { describe, expect, it } from 'vitest';
import {
  formatDuration,
  formatDurationCompact,
  formatEstimate,
  formatHour,
  formatTimeStr,
  parseDuration,
} from './format';

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [5, '5m'],
    [59, '59m'],
    [60, '1h'],
    [90, '1h 30m'],
    [125, '2h 5m'],
    [120, '2h'],
  ])('%i -> %s', (m, out) => {
    expect(formatDuration(m)).toBe(out);
  });
});

describe('formatTimeStr', () => {
  it('passes 24h times through unchanged', () => {
    expect(formatTimeStr('09:05', '24h')).toBe('09:05');
    expect(formatTimeStr('00:00', '24h', 'tr')).toBe('00:00');
  });

  it('formats 12h times, dropping :00', () => {
    expect(formatTimeStr('00:00', '12h')).toBe('12 AM');
    expect(formatTimeStr('00:30', '12h')).toBe('12:30 AM');
    expect(formatTimeStr('09:05', '12h')).toBe('9:05 AM');
    expect(formatTimeStr('12:00', '12h')).toBe('12 PM');
    expect(formatTimeStr('13:45', '12h')).toBe('1:45 PM');
    expect(formatTimeStr('23:00', '12h')).toBe('11 PM');
  });

  it('uses Turkish AM/PM markers', () => {
    expect(formatTimeStr('09:00', '12h', 'tr')).toBe('9 ÖÖ');
    expect(formatTimeStr('15:30', '12h', 'tr')).toBe('3:30 ÖS');
  });
});

describe('formatHour', () => {
  it('pads 24h hours and drops minutes in 12h', () => {
    expect(formatHour(6, '24h', 'en')).toBe('06:00');
    expect(formatHour(0, '12h', 'en')).toBe('12 AM');
    expect(formatHour(12, '12h', 'en')).toBe('12 PM');
    expect(formatHour(15, '12h', 'tr')).toBe('3 ÖS');
  });
});

describe('parseDuration', () => {
  it.each([
    ['90', 90],
    ['45m', 45],
    ['2h', 120],
    ['1h 30m', 90],
    ['1h30', 90],
    [' 2H ', 120],
    ['', null],
    ['soon', null],
    ['1.5h', null],
  ])('%s -> %s', (val, out) => {
    expect(parseDuration(val)).toBe(out);
  });

  it('round-trips formatDuration', () => {
    for (const m of [5, 60, 90, 125]) expect(parseDuration(formatDuration(m))).toBe(m);
  });
});

describe('formatEstimate', () => {
  it.each([
    [5, '5m'],
    [45, '45m'],
    [59, '59m'],
    [60, '1:00'],
    [90, '1:30'],
    [125, '2:05'],
  ])('%i -> %s', (m, out) => {
    expect(formatEstimate(m)).toBe(out);
  });
});

describe('formatDurationCompact', () => {
  it.each([
    [5, '5m'],
    [59, '59m'],
    [60, '1h'],
    [90, '1h30m'],
    [125, '2h5m'],
  ])('%i -> %s', (m, out) => {
    expect(formatDurationCompact(m)).toBe(out);
  });
});
