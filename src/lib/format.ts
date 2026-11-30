// Display formatting for times and durations.
import { pad2 } from './time';

function ampm(h: number, lang: string) {
  if (lang === 'tr') return h < 12 ? 'ÖÖ' : 'ÖS';
  return h < 12 ? 'AM' : 'PM';
}

/** Hour label of the timebox grid: "09:00", or "9 AM" in 12h. */
export function formatHour(hour: number, fmt: '12h' | '24h', lang: string): string {
  if (fmt === '24h') return `${pad2(hour)}:00`;
  const label = ampm(hour, lang);
  if (hour === 0) return `12 ${label}`;
  if (hour === 12) return `12 ${label}`;
  return hour < 12 ? `${hour} ${label}` : `${hour - 12} ${label}`;
}

/** "HH:MM" in the chosen clock format; 12h drops ":00" ("9 AM", "1:45 PM"). */
export function formatTimeStr(timeStr: string, fmt: '12h' | '24h', lang = 'en'): string {
  if (fmt === '24h') return timeStr;
  const [h, m] = timeStr.split(':').map(Number);
  const label = ampm(h, lang);
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return m === 0 ? `${h12} ${label}` : `${h12}:${pad2(m)} ${label}`;
}

/** Minutes as "45m", "1h", "1h 30m". */
export function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** Typed duration ("90", "45m", "2h", "1h 30m") → minutes, or null when unreadable. */
export function parseDuration(val: string): number | null {
  const v = val.trim().toLowerCase();
  const full = v.match(/^(\d+)h\s*(\d+)m?$/);
  if (full) return parseInt(full[1]) * 60 + parseInt(full[2]);
  const hours = v.match(/^(\d+)h$/);
  if (hours) return parseInt(hours[1]) * 60;
  const mins = v.match(/^(\d+)m?$/);
  if (mins) return parseInt(mins[1]);
  return null;
}

/** Minutes without spaces, as on a timebox block: "45m", "1h", "1h30m". */
export function formatDurationCompact(min: number): string {
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}h${min % 60 ? (min % 60) + 'm' : ''}`;
}

/** A task's estimate in its compact list form: "45m" under an hour, else "1:30". */
export function formatEstimate(min: number): string {
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}:${pad2(min % 60)}`;
}
