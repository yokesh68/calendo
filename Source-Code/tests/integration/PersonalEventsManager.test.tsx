import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { PersonalEventsManager } from '../../features/events/PersonalEventsManager';
import type { PersonalEventRecord } from '../../types/calendar';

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

function makeManagerDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const events: PersonalEventRecord[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) migrations.add(Number(params[0]));
      if (sql.includes('INSERT INTO personal_events')) {
        events.push({
          id: String(params[0]),
          userId: String(params[1]),
          linkedHolidayId: params[2] ? String(params[2]) : null,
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
      if (sql.includes('UPDATE personal_events') && sql.includes('SET deleted_at')) {
        const target = events.find((e) => e.id === String(params[2]));
        if (target) target.deletedAt = String(params[0]);
      } else if (sql.includes('UPDATE personal_events')) {
        const target = events.find((e) => e.id === String(params[14]));
        if (target) {
          target.title = String(params[0]);
          target.notes = params[1] ? String(params[1]) : null;
          target.location = params[2] ? String(params[2]) : null;
          target.category = String(params[3]);
          target.colorHex = String(params[4]);
          target.startDate = String(params[5]);
          target.endDate = String(params[6]);
          target.startTime = params[7] ? String(params[7]) : null;
          target.endTime = params[8] ? String(params[8]) : null;
          target.isAllDay = Number(params[9]) === 1;
          target.reminderMinutes = params[10] !== null && params[10] !== undefined ? Number(params[10]) : null;
          target.repeatFrequency = String(params[11]) as PersonalEventRecord['repeatFrequency'];
          target.updatedAt = String(params[13]);
        }
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = Number(sql.match(/version = (\d+)/)?.[1] ?? 1);
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      if (sql.includes('FROM personal_events WHERE id = ?')) {
        const e = events.find((r) => r.id === String(params[0]) && !r.deletedAt);
        if (!e) return null;
        return {
          id: e.id,
          user_id: e.userId,
          linked_holiday_id: e.linkedHolidayId,
          title: e.title,
          notes: e.notes,
          location: e.location,
          category: e.category,
          color_hex: e.colorHex,
          start_date: e.startDate,
          end_date: e.endDate,
          start_time: e.startTime,
          end_time: e.endTime,
          is_all_day: e.isAllDay ? 1 : 0,
          reminder_minutes: e.reminderMinutes,
          repeat_frequency: e.repeatFrequency,
          created_at: e.createdAt,
          updated_at: e.updatedAt,
          deleted_at: e.deletedAt,
        } as unknown as T;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string): Promise<T[]> => {
      if (sql.includes('FROM personal_events')) {
        return events
          .filter((e) => !e.deletedAt)
          .map((e) => ({
            id: e.id,
            user_id: e.userId,
            linked_holiday_id: e.linkedHolidayId,
            title: e.title,
            notes: e.notes,
            location: e.location,
            category: e.category,
            color_hex: e.colorHex,
            start_date: e.startDate,
            end_date: e.endDate,
            start_time: e.startTime,
            end_time: e.endTime,
            is_all_day: e.isAllDay ? 1 : 0,
            reminder_minutes: e.reminderMinutes,
            repeat_frequency: e.repeatFrequency,
            created_at: e.createdAt,
            updated_at: e.updatedAt,
            deleted_at: e.deletedAt,
          })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('PersonalEventsManager Integration (Phase 12)', () => {
  test('creates event with all fields, views details, edits, duplicates, searches, and deletes', async () => {
    const db = makeManagerDb();
    const {
      findByText,
      getAllByText,
      getByText,
      getByPlaceholderText,
      getByLabelText,
      queryByText,
    } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <PersonalEventsManager />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    // 1. Create event with description, timed slot, category, color, reminder, and repeat
    await fireEvent.press(getAllByText('+ New Event')[0]!);
    await fireEvent.changeText(
      getByPlaceholderText('Family Trip, Doctor Visit, Team Offsite...'),
      'Ooty Family Trip',
    );
    await fireEvent.changeText(
      getByPlaceholderText('Agenda, notes, or checklist...'),
      'Botanical garden & toy train',
    );
    await fireEvent(getByLabelText('Toggle all day event'), 'valueChange', false);
    const travelChips = getAllByText('Travel');
    await fireEvent.press(travelChips[travelChips.length - 1]!);
    await fireEvent.press(getByText('Emerald'));
    await fireEvent.press(getByText('1d before'));
    await fireEvent.press(getByText('Yearly'));
    await fireEvent.press(getByText('Save Event'));

    expect(await findByText('Ooty Family Trip')).toBeTruthy();

    // 2. View Details
    await fireEvent.press(getByText('View'));
    expect(await findByText('Personal Event')).toBeTruthy();
    expect(getAllByText('Botanical garden & toy train').length).toBeGreaterThanOrEqual(2);
    await fireEvent.press(getByText('Close'));

    // 3. Edit Event
    await fireEvent.press(getByText('Edit'));
    await fireEvent.changeText(
      getByPlaceholderText('Family Trip, Doctor Visit, Team Offsite...'),
      'Ooty Weekend Retreat',
    );
    await fireEvent.press(getByText('Update Event'));
    expect(await findByText('Ooty Weekend Retreat')).toBeTruthy();

    // 4. Duplicate Event
    await fireEvent.press(getByText('Duplicate'));
    expect(await findByText('Ooty Weekend Retreat (Copy)')).toBeTruthy();

    // 5. Search Events
    await fireEvent.changeText(
      getByPlaceholderText('Search by title, description, location...'),
      '(Copy)',
    );
    expect(queryByText('Ooty Weekend Retreat')).toBeNull();
    expect(getByText('Ooty Weekend Retreat (Copy)')).toBeTruthy();

    // 6. Delete Event with confirmation
    await fireEvent.press(getByText('Delete'));
    expect(await findByText('Delete Personal Event?')).toBeTruthy();
    const delBtns = getAllByText('Delete');
    await fireEvent.press(delBtns[delBtns.length - 1]!);
    expect(await findByText('No Matching Events')).toBeTruthy();
  });
});
