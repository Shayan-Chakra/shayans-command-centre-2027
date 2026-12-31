import { LangCode, WeekdayKey } from '../types/planner';

export const KOLKATA_TZ = 'Asia/Kolkata';
export const PLAN_YEAR = 2027;
export const PLAN_START_DATE = '2027-01-01';
export const PHASE2_START_DATE = '2027-01-19';
export const WEEKDAY_KEYS: WeekdayKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const LOCALE_MAP: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  es: 'es-ES',
};

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseDateKey(dateKey: string): { y: number; m: number; d: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { y, m, d };
}

export function formatDateKey(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/**
 * Pure civil-date addition using UTC calendar math so local DST/timezone
 * offsets never shift an activity to the previous or next day.
 */
export function addDays(dateKey: string, delta: number): string {
  const { y, m, d } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return formatDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function addMonthsToKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}`;
}

export function getKolkataTodayKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: KOLKATA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2027';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getInitialSelectedDate(now: Date = new Date()): string {
  const today = getKolkataTodayKey(now);
  return today >= PLAN_START_DATE ? today : PLAN_START_DATE;
}

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export function getDayOfWeek(dateKey: string): number {
  const { y, m, d } = parseDateKey(dateKey);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Returns canonical weekday key using pure UTC calendar math. */
export function getWeekdayKey(dateKey: string): WeekdayKey {
  return WEEKDAY_KEYS[getDayOfWeek(dateKey)];
}

/** Returns Monday YYYY-MM-DD of the week containing dateKey. */
export function getMondayOfWeek(dateKey: string): string {
  const dow = getDayOfWeek(dateKey);
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  return addDays(dateKey, diffToMon);
}

export function getWeekDays(mondayKey: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayKey, i));
}

export interface MonthCell {
  dateKey: string;
  day: number;
  inMonth: boolean;
}

export function getMonthGrid(year: number, month1To12: number): MonthCell[] {
  const firstKey = formatDateKey(year, month1To12, 1);
  const startKey = getMondayOfWeek(firstKey);
  const daysInMonth = new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
  const lastKey = formatDateKey(year, month1To12, daysInMonth);
  const endMonday = getMondayOfWeek(lastKey);
  const endSunday = addDays(endMonday, 6);

  const cells: MonthCell[] = [];
  let cursor = startKey;
  while (cursor <= endSunday) {
    const { m, d } = parseDateKey(cursor);
    cells.push({
      dateKey: cursor,
      day: d,
      inMonth: m === month1To12,
    });
    cursor = addDays(cursor, 1);
  }
  return cells;
}

export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const utcA = Date.UTC(a.y, a.m - 1, a.d);
  const utcB = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((utcB - utcA) / 86400000);
}

export function isPhase2Date(dateKey: string): boolean {
  return dateKey >= PHASE2_START_DATE;
}

export function isWithinRange(dateKey: string, from?: string, until?: string): boolean {
  if (from && dateKey < from) return false;
  if (until && dateKey > until) return false;
  return true;
}

function toUtcNoonDate(dateKey: string): Date {
  const { y, m, d } = parseDateKey(dateKey);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function formatTime12(hhmm: string): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || m < 0 || m > 59) return '';
  if (h === 24 && m === 0) return '12:00 AM';
  if (h > 23) return '';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${period}`;
}

export function formatTimeRange12(start: string, end?: string): string {
  const startLabel = formatTime12(start);
  if (!startLabel || !end) return startLabel;
  const endLabel = formatTime12(end);
  return endLabel ? `${startLabel} – ${endLabel}` : startLabel;
}

export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatWeekdayLong(dateKey: string, lang: LangCode): string {
  const str = new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
  return capitalize(str);
}

export function formatWeekdayShort(dateKey: string, lang: LangCode): string {
  const str = new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
  return capitalize(str);
}

export function formatFullDate(dateKey: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
}

export function formatShortDayDate(dateKey: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
}

export function formatMonthShort(dateKey: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'short',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
}

export function formatMonthDay(dateKey: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
}

export function formatMonthDayYear(dateKey: string, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcNoonDate(dateKey));
}

export function formatMonthYear(monthKey: string, lang: LangCode): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  const str = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
  return capitalize(str);
}

export function formatWeekRange(mondayKey: string, lang: LangCode): string {
  const sundayKey = addDays(mondayKey, 6);
  return `${formatMonthDay(mondayKey, lang)} – ${formatMonthDay(sundayKey, lang)}`;
}

export function formatEditedAt(ms: number, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE_MAP[lang], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: KOLKATA_TZ,
  }).format(new Date(ms));
}

export function formatShortMD(dateKey: string): string {
  const { m, d } = parseDateKey(dateKey);
  return `${m}/${d}`;
}

export function formatMinutesSeconds(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${pad2(m)}:${pad2(s)}`;
}
