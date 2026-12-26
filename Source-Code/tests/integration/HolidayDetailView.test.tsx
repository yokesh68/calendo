import React from 'react';
import { Share } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type {
  HolidayPlanRecord,
  HolidayReminderRecord,
} from '../../database/repositories/holidayActionsRepository';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { HolidayDetailView } from '../../features/holidays/HolidayDetailView';
import type { HolidayRecord } from '../../types/calendar';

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

function makeDetailTestDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const holidays = new Map<string, HolidayRecord>();
  const bookmarks = new Map<string, { userId: string; holidayId: string; deletedAt: string | null }>();
  const plans: HolidayPlanRecord[] = [];
  const reminders: HolidayReminderRecord[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) {
        migrations.add(Number(params[0]));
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
      if (sql.includes('INSERT OR REPLACE INTO holiday_bookmarks')) {
        const userId = String(params[1]);
        const holidayId = String(params[2]);
        bookmarks.set(`${userId}:${holidayId}`, { userId, holidayId, deletedAt: null });
      }
      if (sql.includes('UPDATE holiday_bookmarks SET deleted_at')) {
        const userId = String(params[1]);
        const holidayId = String(params[2]);
        const bm = bookmarks.get(`${userId}:${holidayId}`);
        if (bm) bm.deletedAt = String(params[0]);
      }
      if (sql.includes('INSERT INTO leave_plans')) {
        plans.unshift({
          id: String(params[0]),
          userId: String(params[1]),
          anchorHolidayId: params[2] ? String(params[2]) : null,
          title: String(params[3]),
          leaveType: String(params[4]),
          startDate: String(params[5]),
          endDate: String(params[6]),
          notes: params[7] ? String(params[7]) : null,
          createdAt: String(params[8]),
          updatedAt: String(params[9]),
        });
      }
      if (sql.includes('INSERT INTO holiday_reminders')) {
        reminders.push({
          id: String(params[0]),
          userId: String(params[1]),
          holidayId: String(params[2]),
          leadDays: Number(params[3]),
          remindDate: String(params[4]),
          remindTime: String(params[5]),
          label: String(params[6]),
          isEnabled: true,
          createdAt: String(params[7]),
        });
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = sql.includes('version = 4')
          ? 4
          : sql.includes('version = 3')
            ? 3
            : sql.includes('version = 2')
              ? 2
              : 1;
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      if (sql.includes('FROM holidays WHERE id = ?')) {
        const h = holidays.get(String(params[0]));
        if (!h) return null;
        return {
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
        } as unknown as T;
      }
      if (sql.includes('FROM holiday_bookmarks')) {
        const bm = bookmarks.get(`${String(params[0])}:${String(params[1])}`);
        return (bm && !bm.deletedAt ? { id: 'fav' } : null) as T | null;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T[]> => {
      if (sql.includes('FROM leave_plans')) {
        return plans
          .filter((p) => p.userId === String(params[0]) && p.anchorHolidayId === String(params[1]))
          .map((p) => ({
            id: p.id,
            user_id: p.userId,
            anchor_holiday_id: p.anchorHolidayId,
            title: p.title,
            leave_type: p.leaveType,
            start_date: p.startDate,
            end_date: p.endDate,
            notes: p.notes,
            created_at: p.createdAt,
            updated_at: p.updatedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM holiday_reminders')) {
        return reminders
          .filter((r) => r.userId === String(params[0]) && r.holidayId === String(params[1]))
          .map((r) => ({
            id: r.id,
            user_id: r.userId,
            holiday_id: r.holidayId,
            lead_days: r.leadDays,
            remind_date: r.remindDate,
            remind_time: r.remindTime,
            label: r.label,
            is_enabled: r.isEnabled ? 1 : 0,
            created_at: r.createdAt,
          })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('HolidayDetailView Integration (Phase 10)', () => {
  test('displays all holiday details, disclaimer, and executes Favorites, Plan, Reminder, Share, and View in Calendar actions', async () => {
    const db = makeDetailTestDb();
    const onViewInCalendar = jest.fn();
    const shareSpy = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });

    const { findByText, getAllByText, getByText, getByTestId } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <HolidayDetailView
              holidayId="tn-2026-01-15-pongal"
              onBack={jest.fn()}
              onViewInCalendar={onViewInCalendar}
            />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    expect(await findByText('Pongal')).toBeTruthy();
    expect(getAllByText('2026-01-15').length).toBeGreaterThanOrEqual(1);
    expect(getByText('Thursday')).toBeTruthy();
    expect(getByText('State')).toBeTruthy();
    expect(getByText('Tamil Nadu (Statewide)')).toBeTruthy();
    expect(getByText('2026-10-06')).toBeTruthy();
    expect(getByText(/G\.O\.\(Ms\.\) No\. 708/)).toBeTruthy();
    expect(getByTestId('official-disclaimer-card')).toBeTruthy();

    // 1. Add to Favorites
    await fireEvent.press(getByText('Add to Favorites'));
    expect(await findByText('Saved in Favorites')).toBeTruthy();

    // 2. Create Personal Plan
    await fireEvent.press(getByText('Create Personal Plan'));
    await fireEvent.press(getByText('Save Plan'));
    expect(await findByText('Personal Plans (1)')).toBeTruthy();
    expect(getByText('Pongal Plan')).toBeTruthy();

    // 3. Add Reminder
    await fireEvent.press(getByText('Add Reminder'));
    await fireEvent.press(getByText('Save Reminder'));
    expect(await findByText('Reminders (1)')).toBeTruthy();
    expect(getByText('Scheduled: 2026-01-14 at 08:00')).toBeTruthy();

    // 4. Share Information
    await fireEvent.press(getByText('Share Information'));
    expect(shareSpy).toHaveBeenCalledTimes(1);

    // 5. View in Calendar
    await fireEvent.press(getByText('View in Calendar'));
    expect(onViewInCalendar).toHaveBeenCalledWith('2026-01-15');

    shareSpy.mockRestore();
  });
});
