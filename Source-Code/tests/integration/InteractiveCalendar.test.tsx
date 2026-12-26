import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { InteractiveCalendar } from '../../features/calendar/InteractiveCalendar';
import type { HolidayRecord, PersonalEventRecord, TaskRecord } from '../../types/calendar';

jest.setTimeout(15000);

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(async () => false),
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => undefined),
    removeItem: jest.fn(async () => undefined),
    clear: jest.fn(async () => undefined),
  },
}));

function makeCalendarDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const holidays = new Map<string, HolidayRecord>();
  const events: PersonalEventRecord[] = [];
  const tasks: TaskRecord[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) migrations.add(Number(params[0]));
      if (sql.includes('INSERT OR REPLACE INTO holidays')) {
        const id = String(params[0]);
        holidays.set(id, {
          id,
          stateCode: String(params[1]),
          holidayDate: String(params[2]),
          year: Number(params[3]),
          titleEn: String(params[4]),
          titleTa: String(params[5]),
          descriptionEn: String(params[6]),
          descriptionTa: String(params[7]),
          category: String(params[8]) as HolidayRecord['category'],
          scope: String(params[9]) as HolidayRecord['scope'],
          isGazetted: Number(params[10]) === 1,
          isRestricted: Number(params[11]) === 1,
          isBankHoliday: Number(params[12]) === 1,
          goReference: params[13] ? String(params[13]) : null,
          updatedAt: String(params[14]),
          countryCode: String(params[15] ?? 'IN'),
          district: params[16] ? String(params[16]) : null,
          officialNotificationUrl: params[17] ? String(params[17]) : null,
          sourceOrganization: params[18] ? String(params[18]) : null,
          publicationDate: params[19] ? String(params[19]) : null,
          verificationStatus: String(params[20] ?? 'verified') as HolidayRecord['verificationStatus'],
          isOptional: Number(params[21]) === 1,
          datasetVersion: String(params[22] ?? '2026.2'),
        });
      }
      if (sql.includes('INSERT INTO personal_events')) {
        events.push({
          id: String(params[0]),
          userId: String(params[1]),
          linkedHolidayId: null,
          title: String(params[3]),
          notes: params[4] ? String(params[4]) : null,
          location: params[5] ? String(params[5]) : null,
          category: String(params[6]),
          colorHex: String(params[7]),
          startDate: String(params[8]),
          endDate: String(params[9] ?? params[8]),
          startTime: params[10] ? String(params[10]) : null,
          endTime: params[11] ? String(params[11]) : null,
          isAllDay: Number(params[12]) === 1,
          reminderMinutes: params[13] !== null && params[13] !== undefined ? Number(params[13]) : null,
          repeatFrequency: (params[14] ? String(params[14]) : 'none') as PersonalEventRecord['repeatFrequency'],
          createdAt: String(params[15]),
          updatedAt: String(params[16]),
          deletedAt: null,
        });
      }
      if (sql.includes('INSERT INTO tasks')) {
        tasks.push({
          id: String(params[0]),
          userId: String(params[1]),
          linkedHolidayId: null,
          linkedEventId: null,
          title: String(params[3]),
          notes: null,
          priority: String(params[5]) as TaskRecord['priority'],
          dueDate: params[6] ? String(params[6]) : null,
          dueTime: null,
          isCompleted: false,
          completedAt: null,
          createdAt: String(params[7]),
          updatedAt: String(params[8]),
          deletedAt: null,
        });
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = Number(sql.match(/version = (\d+)/)?.[1] ?? 1);
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      void params;
      return null;
    },
    getAllAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T[]> => {
      if (sql.includes('FROM holidays')) {
        const year = Number(params[0]);
        const stateCode = String(params[1]);
        return [...holidays.values()]
          .filter((h) => h.year === year && (h.stateCode === stateCode || h.scope === 'national'))
          .map((h) => ({
            id: h.id,
            state_code: h.stateCode,
            country_code: h.countryCode,
            district: h.district,
            holiday_date: h.holidayDate,
            year: h.year,
            title_en: h.titleEn,
            title_ta: h.titleTa,
            description_en: h.descriptionEn,
            description_ta: h.descriptionTa,
            category: h.category,
            scope: h.scope,
            official_notification_url: h.officialNotificationUrl,
            source_organization: h.sourceOrganization,
            publication_date: h.publicationDate,
            verification_status: h.verificationStatus,
            is_gazetted: h.isGazetted ? 1 : 0,
            is_restricted: h.isRestricted ? 1 : 0,
            is_optional: h.isOptional ? 1 : 0,
            is_bank_holiday: h.isBankHoliday ? 1 : 0,
            go_reference: h.goReference,
            dataset_version: h.datasetVersion,
            updated_at: h.updatedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM personal_events')) {
        const prefix = String(params[1]).replace('%', '');
        return events
          .filter((e) => e.startDate.startsWith(prefix))
          .map((e) => ({
            id: e.id,
            user_id: e.userId,
            linked_holiday_id: null,
            title: e.title,
            notes: null,
            location: e.location,
            category: e.category,
            color_hex: e.colorHex,
            start_date: e.startDate,
            start_time: e.startTime,
            end_time: null,
            is_all_day: e.isAllDay ? 1 : 0,
            created_at: e.createdAt,
            updated_at: e.updatedAt,
            deleted_at: null,
          })) as unknown as T[];
      }
      if (sql.includes('FROM tasks')) {
        return tasks.map((t) => ({
          id: t.id,
          user_id: t.userId,
          linked_holiday_id: null,
          linked_event_id: null,
          title: t.title,
          notes: null,
          priority: t.priority,
          due_date: t.dueDate,
          due_time: null,
          is_completed: t.isCompleted ? 1 : 0,
          completed_at: t.completedAt,
          created_at: t.createdAt,
          updated_at: t.updatedAt,
          deleted_at: null,
        })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('InteractiveCalendar Integration (Phase 11)', () => {
  test('switches Month/Week/Day/Year views, handles Today & month navigation, creates multi-color event & task, and opens Event Detail Preview', async () => {
    const db = makeCalendarDb();
    const todayJan15 = new Date(2026, 0, 15, 10, 0, 0);

    const {
      findByText,
      findByTestId,
      getAllByText,
      getByText,
      getByLabelText,
      getByPlaceholderText,
    } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <InteractiveCalendar
              initialDateIso="2026-01-15"
              todayDate={todayJan15}
              onOpenHoliday={jest.fn()}
            />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    // 1. Monthly View shows Pongal on 2026-01-15
    expect(await findByTestId('calendar-monthly-view')).toBeTruthy();
    expect(await findByText('Pongal')).toBeTruthy();

    // 2. Navigate Next Month -> Feb 2026, then Today jumps back to Jan 2026
    await fireEvent.press(getByLabelText('Next month'));
    expect(await findByText('February 2026')).toBeTruthy();
    await fireEvent.press(getAllByText('Today')[0]!);
    expect(await findByText('January 2026')).toBeTruthy();

    // 3. Create a multi-color Personal Event & Task on 2026-01-15
    await fireEvent.press(getByText('+ Event'));
    await fireEvent.changeText(
      getByPlaceholderText('Family Trip, Doctor Visit, Team Offsite...'),
      'Pongal Celebration',
    );
    await fireEvent.press(getByText('Violet'));
    await fireEvent.press(getByText('Save Event'));
    expect(await findByText('Pongal Celebration')).toBeTruthy();

    // Open Event Detail Preview sheet & confirm Holiday Overlap notice
    await fireEvent.press(getByText('Pongal Celebration'));
    expect(
      await findByText('Holiday Overlap: Pongal (official holiday remains separate)'),
    ).toBeTruthy();
    await fireEvent.press(getByText('Close'));

    await fireEvent.press(getByText('+ Task'));
    await fireEvent.changeText(getByPlaceholderText('Prepare holiday checklist'), 'Buy sugarcane');
    await fireEvent.press(getByText('Save Task'));
    expect(await findByText(/Buy sugarcane/)).toBeTruthy();
    expect(await findByTestId('task-indicator-2026-01-15')).toBeTruthy();

    // 4. Switch to Week, Day, and Year views
    await fireEvent.press(getByText('Week'));
    expect(await findByTestId('calendar-weekly-view')).toBeTruthy();

    await fireEvent.press(getByText('Day'));
    expect(await findByTestId('calendar-daily-view')).toBeTruthy();

    await fireEvent.press(getByText('Year'));
    expect(await findByTestId('calendar-yearly-view')).toBeTruthy();
    expect(getByText('2026 Overview')).toBeTruthy();

    // Tapping a month card in Yearly Overview returns to Monthly View
    await fireEvent.press(getByText('Jan'));
    expect(await findByTestId('calendar-monthly-view')).toBeTruthy();
  });
});
