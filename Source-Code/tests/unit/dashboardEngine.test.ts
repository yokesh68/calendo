import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { runMigrationsAndSeed } from '../../database/sqliteClient';
import { SEED_HOLIDAYS } from '../../database/seeds/holidaysSeed';
import { createPersonalEvent } from '../../database/repositories/eventRepository';
import { createTask, toggleTaskCompleted } from '../../database/repositories/taskRepository';
import {
  computeMonthlyOverview,
  diffIsoDays,
  formatCountdownLabel,
  getTimeGreeting,
  loadDashboardSnapshot,
} from '../../services/dashboard/dashboardService';
import { createDefaultGuestProfile } from '../../services/storage/profileStorage';
import type { HolidayRecord, PersonalEventRecord, TaskRecord } from '../../types/calendar';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

/** Lightweight in-memory SQL adapter mimicking calendo.db queries for deterministic unit testing. */
function createInMemoryCalendoDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const states = new Map<string, { code: string; name_en: string; name_ta: string }>();
  const holidays = new Map<string, HolidayRecord>();
  const events: PersonalEventRecord[] = [];
  const tasks: TaskRecord[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) {
        migrations.add(Number(params[0]));
        return { changes: 1 };
      }
      if (sql.includes('INSERT OR REPLACE INTO holiday_dataset_releases')) {
        return { changes: 1 };
      }
      if (sql.includes('INSERT OR IGNORE INTO states')) {
        const code = String(params[0]);
        if (!states.has(code)) {
          states.set(code, { code, name_en: String(params[1]), name_ta: String(params[2]) });
        }
        return { changes: 1 };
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
        return { changes: 1 };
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
        return { changes: 1 };
      }
      if (sql.includes('INSERT INTO tasks')) {
        tasks.push({
          id: String(params[0]),
          userId: String(params[1]),
          linkedHolidayId: params[2] ? String(params[2]) : null,
          linkedEventId: null,
          title: String(params[3]),
          notes: params[4] ? String(params[4]) : null,
          priority: String(params[5]) as TaskRecord['priority'],
          dueDate: params[6] ? String(params[6]) : null,
          dueTime: null,
          isCompleted: false,
          completedAt: null,
          createdAt: String(params[7]),
          updatedAt: String(params[8]),
          deletedAt: null,
        });
        return { changes: 1 };
      }
      if (sql.includes('UPDATE tasks')) {
        const taskId = String(params[3]);
        const target = tasks.find((t) => t.id === taskId);
        if (target) {
          target.isCompleted = Number(params[0]) === 1;
          target.completedAt = params[1] ? String(params[1]) : null;
          target.updatedAt = String(params[2]);
          return { changes: 1 };
        }
        return { changes: 0 };
      }
      return { changes: 0 };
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
        const userId = String(params[0]);
        const prefix = String(params[1]).replace('%', '');
        const cnt = events.filter(
          (e) => e.userId === userId && e.startDate.startsWith(prefix) && !e.deletedAt,
        ).length;
        return { cnt } as T;
      }
      if (sql.includes('COUNT(*) AS cnt FROM tasks')) {
        const userId = String(params[0]);
        const prefix = String(params[1]).replace('%', '');
        const cnt = tasks.filter(
          (t) => t.userId === userId && t.dueDate?.startsWith(prefix) && !t.deletedAt,
        ).length;
        return { cnt } as T;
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
          .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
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
        const userId = String(params[0]);
        const target = String(params[1]);
        const filtered = sql.includes('start_date = ?')
          ? events.filter((e) => e.userId === userId && e.startDate === target && !e.deletedAt)
          : events.filter((e) => e.userId === userId && e.startDate >= target && !e.deletedAt);
        return filtered.map((e) => ({
          id: e.id,
          user_id: e.userId,
          linked_holiday_id: e.linkedHolidayId,
          title: e.title,
          notes: e.notes,
          location: e.location,
          category: e.category,
          color_hex: e.colorHex,
          start_date: e.startDate,
          start_time: e.startTime,
          end_time: e.endTime,
          is_all_day: e.isAllDay ? 1 : 0,
          created_at: e.createdAt,
          updated_at: e.updatedAt,
          deleted_at: e.deletedAt,
        })) as unknown as T[];
      }
      if (sql.includes('FROM tasks')) {
        const userId = String(params[0]);
        return tasks
          .filter((t) => t.userId === userId && !t.deletedAt)
          .map((t) => ({
            id: t.id,
            user_id: t.userId,
            linked_holiday_id: t.linkedHolidayId,
            linked_event_id: t.linkedEventId,
            title: t.title,
            notes: t.notes,
            priority: t.priority,
            due_date: t.dueDate,
            due_time: t.dueTime,
            is_completed: t.isCompleted ? 1 : 0,
            completed_at: t.completedAt,
            created_at: t.createdAt,
            updated_at: t.updatedAt,
            deleted_at: t.deletedAt,
          })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('Dashboard Engine & Verified Holiday Seed Data', () => {
  test('computes greetings, countdowns, and monthly off-days accurately', () => {
    expect(getTimeGreeting(9)).toBe('Good Morning');
    expect(getTimeGreeting(14)).toBe('Good Afternoon');
    expect(getTimeGreeting(19)).toBe('Good Evening');

    expect(diffIsoDays('2026-12-26', '2027-01-01')).toBe(6);
    expect(formatCountdownLabel(0)).toBe('Today');
    expect(formatCountdownLabel(1)).toBe('Tomorrow');
    expect(formatCountdownLabel(6)).toBe('In 6 days');

    const jan2027Holidays = SEED_HOLIDAYS.filter(
      (h) => h.holidayDate.startsWith('2027-01') && h.stateCode === 'TN',
    );
    const janOverview = computeMonthlyOverview({
      year: 2027,
      monthIndex: 0,
      monthHolidays: jan2027Holidays,
      eventsCount: 0,
      tasksCount: 0,
      weekendPolicy: 'sat_sun',
    });
    expect(janOverview.totalDays).toBe(31);
    expect(janOverview.holidaysCount).toBe(7);
    expect(janOverview.offDaysEstimate).toBeGreaterThanOrEqual(10);
  });

  test('loads live dashboard statistics from SQLite seed, events, and tasks', async () => {
    const db = createInMemoryCalendoDb();
    await runMigrationsAndSeed(db);

    const profile = createDefaultGuestProfile();
    const dec26 = new Date(2026, 11, 26, 10, 30, 0);

    const initial = await loadDashboardSnapshot(db, profile, dec26);
    expect(initial.greeting).toBe('Good Morning, Guest Planner');
    expect(initial.selectedState.code).toBe('TN');
    expect(initial.nextUpcomingHoliday?.holiday.titleEn).toBe("New Year's Day");
    expect(initial.nextUpcomingHoliday?.daysRemaining).toBe(6);
    expect(initial.totalYearlyHolidays).toBe(29);
    expect(initial.todayEvents).toHaveLength(0);
    expect(initial.pendingTasksCount).toBe(0);
    expect(initial.completedTasksCount).toBe(0);
    expect(initial.taskCompletionPercent).toBe(0);

    // Add real user event + tasks and confirm live recalculation
    await createPersonalEvent(db, {
      userId: profile.id,
      title: 'Year-End Family Dinner',
      startDate: '2026-12-26',
      startTime: '19:30',
    });
    const t1 = await createTask(db, {
      userId: profile.id,
      title: 'Book Pongal train tickets',
      priority: 'high',
      dueDate: '2026-12-26',
    });
    await createTask(db, {
      userId: profile.id,
      title: 'Buy festive sweets',
      priority: 'medium',
      dueDate: '2026-12-28',
    });
    await toggleTaskCompleted(db, t1.id, true);

    const updated = await loadDashboardSnapshot(db, profile, dec26);
    expect(updated.todayEvents).toHaveLength(1);
    expect(updated.pendingTasksCount).toBe(1);
    expect(updated.completedTasksCount).toBe(1);
    expect(updated.taskCompletionPercent).toBe(50);
    expect(updated.monthlyOverview.eventsCount).toBe(1);
    expect(updated.monthlyOverview.tasksCount).toBe(2);
  });
});
