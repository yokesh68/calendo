import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { HomeDashboard } from '../../features/dashboard/HomeDashboard';
import { createDefaultGuestProfile, createDefaultGuestProfile as makeProfile } from '../../services/storage/profileStorage';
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

function makeTestDb(): DatabaseAdapter {
  const states = new Map<string, { code: string; name_en: string; name_ta: string }>();
  const holidays = new Map<string, HolidayRecord>();
  const events: PersonalEventRecord[] = [];
  const tasks: TaskRecord[] = [];
  const migrations = new Set<number>();

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) migrations.add(sql.includes('VALUES (?, ?)') ? Number(params[0]) : 1);
      if (sql.includes('INSERT OR IGNORE INTO states')) {
        const code = String(params[0]);
        states.set(code, { code, name_en: String(params[1]), name_ta: String(params[2]) });
      }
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
      if (sql.includes('UPDATE tasks')) {
        const t = tasks.find((row) => row.id === String(params[3]));
        if (t) {
          t.isCompleted = Number(params[0]) === 1;
        }
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = sql.includes('version = 2') ? 2 : 1;
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      if (sql.includes('FROM states')) {
        return (states.get(String(params[0])) ?? null) as T | null;
      }
      if (sql.includes('COUNT(*) AS cnt FROM holidays')) {
        const year = Number(params[0]);
        const stateCode = String(params[1]);
        const cnt = [...holidays.values()].filter(
          (h) =>
            h.year === year &&
            (h.stateCode === stateCode || h.scope === 'national') &&
            (h.verificationStatus === 'verified' || h.verificationStatus === 'provisional'),
        ).length;
        return { cnt } as T;
      }
      if (sql.includes('COUNT(*) AS cnt FROM personal_events')) {
        const prefix = String(params[1]).replace('%', '');
        return { cnt: events.filter((e) => e.startDate.startsWith(prefix)).length } as T;
      }
      if (sql.includes('COUNT(*) AS cnt FROM tasks')) {
        const prefix = String(params[1]).replace('%', '');
        return { cnt: tasks.filter((t) => t.dueDate?.startsWith(prefix)).length } as T;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T[]> => {
      if (sql.includes('FROM holidays') && sql.includes('holiday_date >=')) {
        const fromIso = String(params[0]);
        const stateCode = String(params[1]);
        const limit = Number(params[2] ?? 10);
        return [...holidays.values()]
          .filter((h) => h.holidayDate >= fromIso && (h.stateCode === stateCode || h.scope === 'national'))
          .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
          .slice(0, limit)
          .map((h) => ({
            id: h.id,
            state_code: h.stateCode,
            holiday_date: h.holidayDate,
            year: h.year,
            title_en: h.titleEn,
            title_ta: h.titleTa,
            description_en: h.descriptionEn,
            description_ta: h.descriptionTa,
            category: h.category,
            scope: h.scope,
            is_gazetted: h.isGazetted ? 1 : 0,
            is_restricted: h.isRestricted ? 1 : 0,
            is_bank_holiday: h.isBankHoliday ? 1 : 0,
            go_reference: h.goReference,
            updated_at: h.updatedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM holidays') && sql.includes('holiday_date LIKE')) {
        const prefix = String(params[0]).replace('%', '');
        const stateCode = String(params[1]);
        return [...holidays.values()]
          .filter((h) => h.holidayDate.startsWith(prefix) && (h.stateCode === stateCode || h.scope === 'national'))
          .map((h) => ({
            id: h.id,
            state_code: h.stateCode,
            holiday_date: h.holidayDate,
            year: h.year,
            title_en: h.titleEn,
            title_ta: h.titleTa,
            description_en: h.descriptionEn,
            description_ta: h.descriptionTa,
            category: h.category,
            scope: h.scope,
            is_gazetted: h.isGazetted ? 1 : 0,
            is_restricted: h.isRestricted ? 1 : 0,
            is_bank_holiday: h.isBankHoliday ? 1 : 0,
            go_reference: h.goReference,
            updated_at: h.updatedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM personal_events')) {
        const target = String(params[1]);
        const list = sql.includes('start_date = ?')
          ? events.filter((e) => e.startDate === target)
          : events.filter((e) => e.startDate >= target);
        return list.map((e) => ({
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

describe('HomeDashboard Integration', () => {
  test('renders real holiday countdown, KPIs, and updates live on quick-add event and task', async () => {
    const testDb = makeTestDb();
    const fixedDec26 = new Date(2026, 11, 26, 9, 15, 0);
    const onNavigate = jest.fn();

    const { findByText, getAllByText, getByTestId, getByText, getByPlaceholderText } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={testDb}>
          <AuthProvider
            initialSession={{
              mode: 'guest',
              role: 'guest',
              userId: 'guest',
              email: null,
              expiresAt: null,
              lastSyncedAt: null,
            }}
            initialProfile={{ ...createDefaultGuestProfile(), ...makeProfile(), displayName: 'Arjun' }}
          >
            <HomeDashboard onNavigateTab={onNavigate} referenceDate={fixedDec26} />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    expect(await findByText('Good Morning, Arjun')).toBeTruthy();
    expect(getByText('Tamil Nadu (TN) · Chennai')).toBeTruthy();
    expect(getAllByText('In 6 days').length).toBeGreaterThanOrEqual(1);
    expect(getByTestId('stat-yearly-holidays').props.children).toBe(29);
    expect(getByTestId('stat-today-events').props.children).toBe(0);

    // Quick-add a real event
    await fireEvent.press(getAllByText('+ Add Event')[0]!);
    await fireEvent.changeText(getByPlaceholderText('Family Pongal Gathering'), 'Chennai Book Fair');
    await fireEvent.press(getByText('Save Event'));

    expect(await findByText('Chennai Book Fair')).toBeTruthy();
    expect(getByTestId('stat-today-events').props.children).toBe(1);

    // Quick-add a real task
    await fireEvent.press(getAllByText('+ Add Task')[0]!);
    await fireEvent.changeText(getByPlaceholderText('Book Pongal train tickets'), 'Pack travel bag');
    await fireEvent.press(getByText('Save Task'));

    expect(await findByText('Pack travel bag')).toBeTruthy();
    expect(getByTestId('stat-pending-tasks').props.children).toBe(1);
    expect(getByTestId('stat-completed-tasks').props.children).toBe(0);

    // Toggle task complete and verify live progress update
    await fireEvent.press(getByText('Pack travel bag'));
    expect(await findByText('100%')).toBeTruthy();
    expect(getByTestId('stat-pending-tasks').props.children).toBe(0);
    expect(getByTestId('stat-completed-tasks').props.children).toBe(1);

    // Navigate via Quick Action button
    await fireEvent.press(getAllByText('Holidays')[0]!);
    expect(onNavigate).toHaveBeenCalledWith('/(tabs)/holidays');
  });
});
