import { isStrictIsoDate } from '../../asserts/holidayAsserts';
import type { EventRepeatFrequency, PersonalEventRecord } from '../../types/calendar';
import { getWeekdayIndexCivil, parseIsoDateParts } from '../../utils/calendarDateUtils';

const TIME_24H_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export interface EventFormValidationInput {
  title: string;
  startDate: string;
  endDate: string;
  isAllDay: boolean;
  startTime: string;
  endTime: string;
}

export function validatePersonalEventForm(input: EventFormValidationInput): string | null {
  if (!input.title.trim()) {
    return 'Event title is required.';
  }
  if (!isStrictIsoDate(input.startDate.trim())) {
    return 'Start date must be a valid YYYY-MM-DD date.';
  }
  const endDate = input.endDate.trim() || input.startDate.trim();
  if (!isStrictIsoDate(endDate)) {
    return 'End date must be a valid YYYY-MM-DD date.';
  }
  if (endDate < input.startDate.trim()) {
    return 'End date cannot be earlier than start date.';
  }

  if (!input.isAllDay) {
    const startT = input.startTime.trim();
    const endT = input.endTime.trim();
    if (startT && !TIME_24H_RE.test(startT)) {
      return 'Start time must be in 24-hour HH:mm format (e.g. 09:30).';
    }
    if (endT && !TIME_24H_RE.test(endT)) {
      return 'End time must be in 24-hour HH:mm format (e.g. 17:00).';
    }
    if (startT && endT && endDate === input.startDate.trim() && endT < startT) {
      return 'End time cannot be earlier than start time on the same day.';
    }
  }
  return null;
}

export function formatReminderMinutesLabel(minutes: number | null): string {
  if (minutes === null) return 'No reminder';
  if (minutes === 0) return 'At event time';
  if (minutes < 60) return `${minutes} min before`;
  if (minutes === 60) return '1 hour before';
  if (minutes === 1440) return '1 day before';
  return `${minutes} min before`;
}

export function formatRepeatFrequencyLabel(freq: EventRepeatFrequency): string {
  switch (freq) {
    case 'daily':
      return 'Daily';
    case 'weekly':
      return 'Weekly';
    case 'monthly':
      return 'Monthly';
    case 'yearly':
      return 'Yearly';
    case 'none':
    default:
      return 'Does not repeat';
  }
}

/**
 * Determines whether a personal event occurs on a given civil YYYY-MM-DD date,
 * supporting multi-day spans and daily/weekly/monthly/yearly recurrences.
 */
export function doesPersonalEventOccurOnDate(
  event: PersonalEventRecord,
  isoDate: string,
): boolean {
  if (isoDate < event.startDate) {
    return false;
  }
  if (isoDate >= event.startDate && isoDate <= event.endDate) {
    return true;
  }
  if (event.repeatFrequency === 'none') {
    return false;
  }

  const start = parseIsoDateParts(event.startDate);
  const target = parseIsoDateParts(isoDate);

  switch (event.repeatFrequency) {
    case 'daily':
      return true;
    case 'weekly':
      return getWeekdayIndexCivil(event.startDate) === getWeekdayIndexCivil(isoDate);
    case 'monthly':
      return start.day === target.day;
    case 'yearly':
      return start.month === target.month && start.day === target.day;
    default:
      return false;
  }
}

/**
 * Expands personal events across all days in a given year so calendar views
 * display multi-day and recurring personal events accurately without altering official holidays.
 */
export function expandEventsForCalendarDate(
  events: PersonalEventRecord[],
  isoDate: string,
): PersonalEventRecord[] {
  return events.filter((evt) => doesPersonalEventOccurOnDate(evt, isoDate));
}

export function searchPersonalEventsList(
  events: PersonalEventRecord[],
  query: string,
  category: string | 'all' = 'all',
): PersonalEventRecord[] {
  const q = query.trim().toLowerCase();
  return events.filter((evt) => {
    if (category !== 'all' && evt.category !== category) {
      return false;
    }
    if (!q) return true;
    const hay = `${evt.title} ${evt.notes ?? ''} ${evt.location ?? ''} ${evt.category}`.toLowerCase();
    return hay.includes(q);
  });
}
