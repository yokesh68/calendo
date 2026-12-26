import { LIGHT_COLORS } from '../../constants/colors';
import { SEED_HOLIDAYS } from '../../database/seeds/holidaysSeed';
import {
  buildMonthGridMatrix,
  buildWeekStrip,
  buildYearOverview,
} from '../../services/calendar/calendarEngineService';
import type { PersonalEventRecord, TaskRecord } from '../../types/calendar';
import {
  addDaysCivil,
  formatCivilDisplayDate,
  getDaysInMonthCivil,
  getWeekdayIndexCivil,
  isLeapYear,
  shiftYearMonth,
  toLocalCivilIsoDate,
} from '../../utils/calendarDateUtils';

describe('Phase 11 — Timezone-Safe Calendar Date & Engine Calculations', () => {
  test('handles leap years, month rollovers, and local civil dates accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2028)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);

    expect(getDaysInMonthCivil(2024, 2)).toBe(29);
    expect(getDaysInMonthCivil(2026, 2)).toBe(28);
    expect(getDaysInMonthCivil(2026, 1)).toBe(31);
    expect(getDaysInMonthCivil(2026, 4)).toBe(30);

    expect(addDaysCivil('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysCivil('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftYearMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftYearMonth(2027, 1, -1)).toEqual({ year: 2026, month: 12 });

    expect(getWeekdayIndexCivil('2026-01-15')).toBe(4); // Thursday
    expect(formatCivilDisplayDate('2026-01-15')).toBe('Thursday, 15 January 2026');

    // Local midnight date formats identically without UTC shift
    const localMidnight = new Date(2026, 0, 15, 0, 5, 0);
    expect(toLocalCivilIsoDate(localMidnight)).toBe('2026-01-15');
  });

  test('builds month matrix with multi-event colors, holiday dots, and task indicators', () => {
    const janHolidays = SEED_HOLIDAYS.filter((h) => h.holidayDate.startsWith('2026-01'));
    const events: PersonalEventRecord[] = [
      {
        id: 'e1',
        userId: 'guest',
        linkedHolidayId: null,
        title: 'Morning Puja',
        notes: null,
        location: null,
        category: 'personal',
        colorHex: '#7C3AED',
        startDate: '2026-01-15',
        endDate: '2026-01-15',
        startTime: '07:00',
        endTime: null,
        isAllDay: false,
        reminderMinutes: 60,
        repeatFrequency: 'none',
        createdAt: '',
        updatedAt: '',
        deletedAt: null,
      },
      {
        id: 'e2',
        userId: 'guest',
        linkedHolidayId: null,
        title: 'Family Feast',
        notes: null,
        location: null,
        category: 'family',
        colorHex: '#DC2626',
        startDate: '2026-01-15',
        endDate: '2026-01-15',
        startTime: '13:00',
        endTime: null,
        isAllDay: false,
        reminderMinutes: null,
        repeatFrequency: 'none',
        createdAt: '',
        updatedAt: '',
        deletedAt: null,
      },
    ];
    const tasks: TaskRecord[] = [
      {
        id: 't1',
        userId: 'guest',
        linkedHolidayId: null,
        linkedEventId: null,
        title: 'Prepare Pongal pot',
        notes: null,
        priority: 'high',
        dueDate: '2026-01-15',
        dueTime: null,
        isCompleted: false,
        completedAt: null,
        createdAt: '',
        updatedAt: '',
        deletedAt: null,
      },
    ];

    const matrix = buildMonthGridMatrix({
      year: 2026,
      month: 1,
      todayIso: '2026-01-15',
      selectedIso: '2026-01-15',
      holidays: janHolidays,
      events,
      tasks,
      colors: LIGHT_COLORS,
    });

    expect(matrix.length % 7).toBe(0);
    const pongalCell = matrix.find((c) => c.isoDate === '2026-01-15')!;
    expect(pongalCell.isToday).toBe(true);
    expect(pongalCell.isSelected).toBe(true);
    expect(pongalCell.dotColors).toContain('#7C3AED');
    expect(pongalCell.dotColors).toContain('#DC2626');
    expect(pongalCell.taskCount).toBe(1);
    expect(pongalCell.pendingTaskCount).toBe(1);
  });

  test('builds 7-day week strip and 12-month yearly overview cleanly', () => {
    const week = buildWeekStrip({
      selectedIso: '2026-01-15',
      todayIso: '2026-01-15',
      holidays: SEED_HOLIDAYS,
      events: [],
      tasks: [],
      colors: LIGHT_COLORS,
    });
    expect(week).toHaveLength(7);
    expect(week[0]!.isoDate).toBe('2026-01-11'); // Sunday
    expect(week[6]!.isoDate).toBe('2026-01-17'); // Saturday

    const year2026 = buildYearOverview({
      year: 2026,
      holidays: SEED_HOLIDAYS.filter((h) => h.year === 2026 && h.stateCode === 'TN'),
      events: [],
      tasks: [],
    });
    expect(year2026).toHaveLength(12);
    expect(year2026[0]!.monthName).toBe('January');
    expect(year2026[0]!.holidayCount).toBeGreaterThanOrEqual(5);
  });
});
