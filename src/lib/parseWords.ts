// Word lists shared by the quick-entry parsers (`parseTask.ts`, `parseRepeat.ts`).
import { addDays } from 'date-fns';
import { toYmd } from './date';

export const WEEKDAYS: [RegExp, number][] = [
  [/^(monday|mon|pazartesi)$/i, 1],
  [/^(tuesday|tues|tue|salı|sali)$/i, 2],
  [/^(wednesday|wed|çarşamba|carsamba)$/i, 3],
  [/^(thursday|thurs|thu|perşembe|persembe)$/i, 4],
  [/^(friday|fri|cuma)$/i, 5],
  [/^(saturday|cumartesi)$/i, 6],
  [/^(sunday|pazar)$/i, 0],
];
// Longest names first so "cumartesi" isn't read as "cuma".
export const WEEKDAY_WORDS =
  'cumartesi|pazartesi|wednesday|thursday|saturday|çarşamba|carsamba|perşembe|persembe|tuesday|monday|friday|sunday|thurs|tues|pazar|cuma|salı|sali|mon|tue|wed|thu|fri';

export const SMALL_NUMBERS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  bir: 1,
  iki: 2,
  üç: 3,
  uc: 3,
  dört: 4,
  dort: 4,
  beş: 5,
  bes: 5,
};
export const NUMBER = '(\\d{1,3}|an?|one|two|three|four|five|bir|iki|üç|uc|dört|dort|beş|bes)';
export const toNumber = (w: string) => SMALL_NUMBERS[w.toLocaleLowerCase('tr')] ?? Number(w);

export function weekdayNum(word: string): number | null {
  return WEEKDAYS.find(([re]) => re.test(word))?.[1] ?? null;
}

/** Same weekday counts as today. */
export function nextWeekday(now: Date, day: number): string {
  return toYmd(addDays(now, (day - now.getDay() + 7) % 7));
}
