import type { HolidayRecord } from '../types/calendar';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates strict YYYY-MM-DD calendar date without silently flipping month/day.
 * Rejects impossible calendar dates (e.g., 2026-02-30 or 2026-15-01).
 */
export function isStrictIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [yStr, mStr, dStr] = value.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;

  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Guards every holiday record before insertion or dataset update:
 * - Prevents DD/MM inversion or year mismatches.
 * - Requires authoritative provenance (sourceOrganization, publicationDate, HTTPS URL)
 *   for any holiday marked 'verified' or 'provisional'.
 */
export function assertValidHolidayRecord(holiday: HolidayRecord): void {
  if (!holiday.id.trim()) {
    throw new Error('Holiday id must not be empty.');
  }
  if (!holiday.titleEn.trim()) {
    throw new Error(`Holiday ${holiday.id} must have an English title.`);
  }
  if (!isStrictIsoDate(holiday.holidayDate)) {
    throw new Error(
      `Holiday ${holiday.id} has invalid date "${holiday.holidayDate}" (must be strict YYYY-MM-DD).`,
    );
  }
  const dateYear = Number(holiday.holidayDate.slice(0, 4));
  if (dateYear !== holiday.year) {
    throw new Error(
      `Holiday ${holiday.id} year (${holiday.year}) does not match holidayDate (${holiday.holidayDate}).`,
    );
  }
  if (!holiday.countryCode.trim() || !holiday.stateCode.trim()) {
    throw new Error(`Holiday ${holiday.id} must specify countryCode and stateCode.`);
  }

  if (holiday.verificationStatus === 'verified' || holiday.verificationStatus === 'provisional') {
    if (!holiday.sourceOrganization?.trim()) {
      throw new Error(
        `Confirmed/provisional holiday ${holiday.id} requires sourceOrganization.`,
      );
    }
    if (!holiday.publicationDate || !isStrictIsoDate(holiday.publicationDate)) {
      throw new Error(
        `Confirmed/provisional holiday ${holiday.id} requires valid publicationDate (YYYY-MM-DD).`,
      );
    }
    if (
      !holiday.officialNotificationUrl ||
      !holiday.officialNotificationUrl.startsWith('https://')
    ) {
      throw new Error(
        `Confirmed/provisional holiday ${holiday.id} requires an HTTPS officialNotificationUrl.`,
      );
    }
  }
}

export function isConfirmedGovernmentHoliday(holiday: HolidayRecord): boolean {
  return (
    holiday.verificationStatus === 'verified' ||
    holiday.verificationStatus === 'provisional'
  );
}
