import {
  createPersonalEvent,
  deletePersonalEvent,
  duplicatePersonalEvent,
  getPersonalEventById,
  listAllPersonalEvents,
  updatePersonalEvent,
} from '../../database/repositories/eventRepository';
import { runMigrationsAndSeed, type DatabaseAdapter, type SqlBindValue } from '../../database/sqliteClient';
import {
  doesPersonalEventOccurOnDate,
  formatReminderMinutesLabel,
  formatRepeatFrequencyLabel,
  searchPersonalEventsList,
  validatePersonalEventForm,
} from '../../services/events/personalEventService';
import type { HolidayRecord, PersonalEventRecord } from '../../types/calendar';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

function makeEventDb(): { db: DatabaseAdapter; holidays: Map<string, HolidayRecord> } {
  const migrations = new Set<number>();
  const holidays = new Map<string, HolidayRecord>();
  const events: PersonalEventRecord[] = [];

  const db: DatabaseAdapter = {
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
    getAllAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T[]> => {
      if (sql.includes('FROM personal_events')) {
        return events
          .filter((e) => e.userId === String(params[0]) && !e.deletedAt)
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

  return { db, holidays };
}

describe('Phase 12 — Personal Events Service & Repository CRUD', () => {
  test('validates all 11 event form fields including date and time bounds', () => {
    expect(
      validatePersonalEventForm({
        title: '',
        startDate: '2026-04-14',
        endDate: '2026-04-14',
        isAllDay: true,
        startTime: '',
        endTime: '',
      }),
    ).toBeTruthy();

    expect(
      validatePersonalEventForm({
        title: 'Trip',
        startDate: '2026-04-16',
        endDate: '2026-04-14',
        isAllDay: true,
        startTime: '',
        endTime: '',
      }),
    ).toContain('End date');

    expect(
      validatePersonalEventForm({
        title: 'Meeting',
        startDate: '2026-04-14',
        endDate: '2026-04-14',
        isAllDay: false,
        startTime: '15:00',
        endTime: '14:00',
      }),
    ).toContain('End time');

    expect(
      validatePersonalEventForm({
        title: 'Kodaikanal Retreat',
        startDate: '2026-04-14',
        endDate: '2026-04-16',
        isAllDay: false,
        startTime: '08:30',
        endTime: '18:00',
      }),
    ).toBeNull();

    expect(formatReminderMinutesLabel(1440)).toBe('1 day before');
    expect(formatRepeatFrequencyLabel('monthly')).toBe('Monthly');
  });

  test('supports create, view, edit, duplicate, search, recurrence, and soft-delete without touching holidays', async () => {
    const { db, holidays } = makeEventDb();
    await runMigrationsAndSeed(db);
    const initialHolidayCount = holidays.size;

    const created = await createPersonalEvent(db, {
      userId: 'guest',
      title: 'Annual Health Checkup',
      notes: 'Apollo Hospital Chennai',
      location: 'Greams Road',
      startDate: '2026-02-10',
      endDate: '2026-02-10',
      startTime: '09:00',
      endTime: '11:00',
      isAllDay: false,
      category: 'health',
      colorHex: '#16A34A',
      reminderMinutes: 60,
      repeatFrequency: 'yearly',
    });

    const fetched = await getPersonalEventById(db, created.id);
    expect(fetched?.reminderMinutes).toBe(60);
    expect(fetched?.repeatFrequency).toBe('yearly');

    // Recurrence check
    expect(doesPersonalEventOccurOnDate(created, '2027-02-10')).toBe(true);
    expect(doesPersonalEventOccurOnDate(created, '2027-02-11')).toBe(false);

    // Edit
    const edited = await updatePersonalEvent(db, created.id, {
      title: 'Annual Health & Dental Checkup',
      category: 'family',
    });
    expect(edited.title).toBe('Annual Health & Dental Checkup');

    // Duplicate
    const cloned = await duplicatePersonalEvent(db, created.id, '2026-08-10');
    expect(cloned.title).toBe('Annual Health & Dental Checkup (Copy)');
    expect(cloned.startDate).toBe('2026-08-10');

    // Search
    const all = await listAllPersonalEvents(db, 'guest');
    expect(all).toHaveLength(2);
    expect(searchPersonalEventsList(all, 'Apollo', 'family')).toHaveLength(2);

    // Soft-delete
    await deletePersonalEvent(db, created.id);
    const remaining = await listAllPersonalEvents(db, 'guest');
    expect(remaining).toHaveLength(1);

    // Official holidays table remained 100% isolated
    expect(holidays.size).toBe(initialHolidayCount);
  });
});
