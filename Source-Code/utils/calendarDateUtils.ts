export interface IsoDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export const MONTH_NAMES_EN = [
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
] as const;

export const MONTH_SHORT_EN = [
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
] as const;

export const WEEKDAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const WEEKDAY_FULL_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/**
 * Formats a Date into local civil YYYY-MM-DD without UTC conversion drift
 * (safe in IST UTC+05:30 and all non-UTC timezones).
 */
export function toLocalCivilIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIsoDateParts(year: number, monthOneBased: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(monthOneBased).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDateParts(isoDate: string): IsoDateParts {
  const [yStr, mStr, dStr] = isoDate.split('-');
  return {
    year: Number(yStr),
    month: Number(mStr),
    day: Number(dStr),
  };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonthCivil(year: number, monthOneBased: number): number {
  if (monthOneBased === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(monthOneBased)) {
    return 30;
  }
  return 31;
}

/**
 * Returns day of week (0 = Sun .. 6 = Sat) using UTC calendar arithmetic,
 * completely unaffected by device timezone or DST.
 */
export function getWeekdayIndexCivil(isoDate: string): number {
  const { year, month, day } = parseIsoDateParts(isoDate);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

/**
 * Adds or subtracts whole calendar days safely using UTC noon anchor.
 */
export function addDaysCivil(isoDate: string, deltaDays: number): string {
  const { year, month, day } = parseIsoDateParts(isoDate);
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
  return formatIsoDateParts(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate(),
  );
}

/**
 * Shifts (year, monthOneBased) cleanly across year boundaries.
 */
export function shiftYearMonth(
  year: number,
  monthOneBased: number,
  deltaMonths: number,
): { year: number; month: number } {
  const totalMonths = year * 12 + (monthOneBased - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export function formatCivilDisplayDate(isoDate: string): string {
  const { year, month, day } = parseIsoDateParts(isoDate);
  const weekday = WEEKDAY_FULL_EN[getWeekdayIndexCivil(isoDate)] ?? '';
  const monthName = MONTH_NAMES_EN[month - 1] ?? '';
  return `${weekday}, ${day} ${monthName} ${year}`;
}
