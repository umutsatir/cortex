// Calendar dates as stored on tasks: local "yyyy-MM-dd" strings.
import { format } from 'date-fns';

/** A local date as "yyyy-MM-dd". */
export function toYmd(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Today's local date as "yyyy-MM-dd". */
export function todayYmd(): string {
  return toYmd(new Date());
}
