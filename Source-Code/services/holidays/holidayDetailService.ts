import type { HolidayRecord } from '../../types/calendar';
import { formatCategoryDisplay, getApplicableRegionLabel } from './holidayDirectoryService';

const FULL_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const OFFICIAL_DISCLAIMER_TEXT =
  'Independent Information Notice: CALENDO is an independent personal calendar and holiday reference app. It is not affiliated with any government agency and does not issue, approve, or process official government leaves, holiday orders, or public services.';

export function getFullWeekdayName(isoDate: string): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return FULL_WEEKDAYS[dt.getUTCDay()] ?? '';
}

export function subtractDaysFromIso(isoDate: string, days: number): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatVerificationStatusLabel(status: HolidayRecord['verificationStatus']): string {
  switch (status) {
    case 'verified':
      return 'Verified Government Notification';
    case 'provisional':
      return 'Provisional (Subject to Moon Sighting)';
    case 'unverified':
    default:
      return 'Unverified Regional / Cultural Observance';
  }
}

export function buildHolidayShareMessage(holiday: HolidayRecord): string {
  const dayName = getFullWeekdayName(holiday.holidayDate);
  const region = getApplicableRegionLabel(holiday);
  const category = formatCategoryDisplay(holiday.category);
  const verification = formatVerificationStatusLabel(holiday.verificationStatus);

  return [
    `${holiday.titleEn} (${holiday.titleTa})`,
    `Date: ${holiday.holidayDate} (${dayName})`,
    `Category: ${category}`,
    `Applicable Region: ${region}`,
    `Status: ${verification}`,
    holiday.sourceOrganization ? `Official Source: ${holiday.sourceOrganization}` : null,
    holiday.goReference ? `Reference: ${holiday.goReference}` : null,
    holiday.officialNotificationUrl ? `Portal: ${holiday.officialNotificationUrl}` : null,
    '',
    'Shared via CALENDO — Independent Holiday Reference App (not an official government approval service).',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}
