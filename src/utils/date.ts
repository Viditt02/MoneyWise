/**
 * Local calendar-date utilities for MoneyWise.
 *
 * All dates are represented as YYYY-MM-DD strings and arithmetic uses UTC-midnight
 * calendar day numbers so timezone offsets and daylight-saving transitions never
 * cause off-by-one day errors.
 */

const MS_PER_DAY = 86_400_000;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTH_NAMES_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface ParsedCalendarDate {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns today's date in the user's local timezone as YYYY-MM-DD.
 */
export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Checks whether a given year is a Gregorian leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the exact number of days in a calendar month (1–12).
 */
export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

/**
 * Strictly parses a YYYY-MM-DD date string and rejects impossible calendar dates
 * such as 2025-02-29 or 2026-04-31.
 */
export function parseLocalDate(dateStr: string): ParsedCalendarDate | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = ISO_DATE_REGEX.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1970 || year > 2100) return null;
  if (month < 1 || month > 12) return null;

  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;

  return { year, month, day };
}

export function isValidCalendarDate(dateStr: string): boolean {
  return parseLocalDate(dateStr) !== null;
}

/**
 * Converts a valid YYYY-MM-DD date string to an integer UTC day index.
 */
function toUtcDayNumber(dateStr: string): number {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }
  return Math.floor(Date.UTC(parsed.year, parsed.month - 1, parsed.day) / MS_PER_DAY);
}

/**
 * Compares two YYYY-MM-DD strings chronologically.
 * Returns < 0 if a < b, 0 if equal, > 0 if a > b.
 */
export function compareDateStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Computes the exact calendar-day difference (toDate - fromDate).
 * Positive if toDate is after fromDate, 0 if same day, negative if earlier.
 */
export function calendarDayDiff(fromDateStr: string, toDateStr: string): number {
  return toUtcDayNumber(toDateStr) - toUtcDayNumber(fromDateStr);
}

/**
 * Adds (or subtracts) calendar days to a YYYY-MM-DD date string safely across
 * month, year, and leap-year boundaries.
 */
export function addCalendarDays(dateStr: string, deltaDays: number): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const year = utc.getUTCFullYear();
  const month = pad2(utc.getUTCMonth() + 1);
  const day = pad2(utc.getUTCDate());
  return `${year}-${month}-${day}`;
}

/**
 * "This Week" / "Last 7 Days" is ALWAYS defined as today and the 6 preceding
 * calendar days (7 calendar days inclusive), not Monday–Sunday.
 */
export function getLastSevenDaysRange(todayStr: string): {
  start: string;
  end: string;
  dates: string[];
} {
  const start = addCalendarDays(todayStr, -6);
  const dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.push(addCalendarDays(todayStr, offset));
  }
  return { start, end: todayStr, dates };
}

/**
 * Previous 7-day window immediately preceding the last 7 days (days -13 through -7).
 */
export function getPreviousSevenDaysRange(todayStr: string): {
  start: string;
  end: string;
} {
  return {
    start: addCalendarDays(todayStr, -13),
    end: addCalendarDays(todayStr, -7),
  };
}

/**
 * Returns the inclusive start and end calendar dates of the current month.
 */
export function getCurrentMonthRange(todayStr: string): {
  start: string;
  end: string;
  monthLabel: string;
} {
  const parsed = parseLocalDate(todayStr);
  if (!parsed) {
    throw new Error(`Invalid calendar date: ${todayStr}`);
  }
  const start = `${parsed.year}-${pad2(parsed.month)}-01`;
  const end = `${parsed.year}-${pad2(parsed.month)}-${pad2(daysInMonth(parsed.year, parsed.month))}`;
  const monthLabel = `${MONTH_NAMES_LONG[parsed.month - 1]} ${parsed.year}`;
  return { start, end, monthLabel };
}

/**
 * Formats a YYYY-MM-DD date string for display, e.g. "15 Dec 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.day} ${MONTH_NAMES_SHORT[parsed.month - 1]} ${parsed.year}`;
}

/**
 * Formats a short chart axis label, e.g. "15 Dec".
 */
export function formatShortAxisDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.day} ${MONTH_NAMES_SHORT[parsed.month - 1]}`;
}
