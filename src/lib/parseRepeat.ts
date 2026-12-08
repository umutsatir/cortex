// The repeat part of quick entry: "every day", "every 2 weeks", "every mon wed fri",
// "her ay", "3 günde bir", "her pazartesi ve perşembe".
import type { Recurrence } from '../types';
import type { Take } from './parseTask';
import { encodeRule, MAX_EVERY } from './recurrence';
import { nextWeekday, toNumber, weekdayNum, WEEKDAY_WORDS } from './parseWords';

export interface ParsedRepeat {
  recurrence: Recurrence | null;
  /** The first day, when the rule names weekdays. */
  date: string | null;
  /** Months between occurrences; the caller adds the day of the month once the date is known. */
  monthly: number | null;
}

const WD = `(?:${WEEKDAY_WORDS})`;
const WD_SEPARATOR = '(?:\\s*,\\s*|\\s+(?:and|ve|&)\\s+|\\s+)';
const COUNT = '(other|\\d{1,2}|two|three|four|five|iki|üç|uc|dört|dort|beş|bes)';

/** Unit of "days"/"günde" etc. */
function unitOf(word: string): 'day' | 'week' | 'month' | 'year' {
  const w = word.toLocaleLowerCase('tr');
  if (/^(day|gün|gun)/.test(w)) return 'day';
  if (/^(week|hafta)/.test(w)) return 'week';
  if (/^(month|ay)/.test(w)) return 'month';
  return 'year';
}

export function takeRepeat(take: Take, now: Date): ParsedRepeat {
  const out: ParsedRepeat = { recurrence: null, date: null, monthly: null };
  const set = (unit: 'day' | 'week' | 'month' | 'year', every: number) => {
    if (every < 1 || every > MAX_EVERY) return false;
    if (unit === 'month') out.monthly = every;
    else out.recurrence = encodeRule(unit === 'week' ? { unit, every, days: [] } : { unit, every });
  };
  const found = () => out.recurrence !== null || out.monthly !== null;

  // "every monday", "every mon, wed and fri" — also sets the first date.
  take(`(?:every|her)\\s+(${WD}(?:${WD_SEPARATOR}${WD})*)`, 'repeat', (m) => {
    const words = m[2].split(/[\s,&]+/).filter((w) => !/^(and|ve)$/i.test(w));
    const days = words.map(weekdayNum);
    if (days.some((d) => d === null)) return false;
    const unique = [...new Set(days as number[])];
    out.recurrence = encodeRule({ unit: 'week', every: 1, days: unique.length > 1 ? unique : [] });
    out.date = unique.map((d) => nextWeekday(now, d)).sort()[0];
  });
  // "every 3 days", "every other week"
  if (!found()) {
    take(`every\\s+${COUNT}\\s+(days?|weeks?|months?|years?)`, 'repeat', (m) =>
      set(unitOf(m[3]), m[2].toLowerCase() === 'other' ? 2 : toNumber(m[2])),
    );
  }
  // "3 günde bir", "her 2 haftada bir", "iki ayda bir"
  if (!found()) {
    take(`(?:her\\s+)?${COUNT}\\s+(günde|gunde|haftada|ayda|yılda|yilda|senede)\\s+bir`, 'repeat', (m) =>
      set(unitOf(m[3].replace('sene', 'yıl')), toNumber(m[2])),
    );
  }
  const presets: [string, 'day' | 'week' | 'month' | 'year' | 'weekdays'][] = [
    ['every\\s+weekday|weekdays|hafta\\s*içi(?:\\s+her\\s+gün)?|hafta\\s*ici', 'weekdays'],
    ['every\\s*day|daily|her\\s*gün|her\\s*gun', 'day'],
    ['every\\s+week|weekly|her\\s+hafta|haftalık|haftalik', 'week'],
    ['every\\s+month|monthly|her\\s+ay|aylık|aylik', 'month'],
    ['every\\s+year|yearly|annually|her\\s+yıl|her\\s+yil|her\\s+sene|yıllık|yillik', 'year'],
  ];
  for (const [pattern, unit] of presets) {
    if (found()) break;
    take(`(${pattern})`, 'repeat', () => {
      if (unit === 'weekdays') out.recurrence = 'weekdays';
      else set(unit, 1);
    });
  }
  return out;
}
