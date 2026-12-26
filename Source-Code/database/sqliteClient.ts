import * as SQLite from 'expo-sqlite';

import { assertValidHolidayRecord } from '../asserts/holidayAsserts';
import type { HolidayRecord } from '../types/calendar';
import { INITIAL_SCHEMA_SQL } from './migrations/001_initial_schema';
import { MIGRATION_002_SQL } from './migrations/002_holiday_sources_and_releases';
import { SEED_HOLIDAYS, SEED_STATES } from './seeds/holidaysSeed';
import { INITIAL_DATASET_RELEASES } from './seeds/officialSources';

export type SqlBindValue = string | number | null;

export interface DatabaseAdapter {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params?: SqlBindValue[]): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params?: SqlBindValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params?: SqlBindValue[]): Promise<T | null>;
}

/**
 * Production Expo SQLite adapter wrapping `expo-sqlite` async APIs.
 */
export function createExpoSqliteAdapter(db: SQLite.SQLiteDatabase): DatabaseAdapter {
  return {
    execAsync: (sql) => db.execAsync(sql),
    runAsync: async (sql, params = []) => {
      const res = await db.runAsync(sql, params);
      return { changes: res.changes };
    },
    getAllAsync: <T,>(sql: string, params: SqlBindValue[] = []) =>
      db.getAllAsync<T>(sql, params),
    getFirstAsync: <T,>(sql: string, params: SqlBindValue[] = []) =>
      db.getFirstAsync<T>(sql, params),
  };
}

let cachedAdapter: DatabaseAdapter | null = null;
let initializationPromise: Promise<DatabaseAdapter> | null = null;

export async function initializeDatabase(customAdapter?: DatabaseAdapter): Promise<DatabaseAdapter> {
  if (customAdapter) {
    await runMigrationsAndSeed(customAdapter);
    return customAdapter;
  }

  if (cachedAdapter) {
    return cachedAdapter;
  }

  if (!initializationPromise) {
    initializationPromise = (async () => {
      const rawDb = await SQLite.openDatabaseAsync('calendo.db');
      const adapter = createExpoSqliteAdapter(rawDb);
      await runMigrationsAndSeed(adapter);
      cachedAdapter = adapter;
      return adapter;
    })();
  }

  return initializationPromise;
}

export async function upsertHolidayRecord(
  db: DatabaseAdapter,
  holiday: HolidayRecord,
): Promise<void> {
  assertValidHolidayRecord(holiday);
  await db.runAsync(
    `INSERT OR REPLACE INTO holidays (
      id, state_code, holiday_date, year, title_en, title_ta,
      description_en, description_ta, category, scope,
      is_gazetted, is_restricted, is_bank_holiday, go_reference, updated_at,
      country_code, district, official_notification_url, source_organization,
      publication_date, verification_status, is_optional, dataset_version
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      holiday.id,
      holiday.stateCode,
      holiday.holidayDate,
      holiday.year,
      holiday.titleEn,
      holiday.titleTa,
      holiday.descriptionEn,
      holiday.descriptionTa,
      holiday.category,
      holiday.scope,
      holiday.isGazetted ? 1 : 0,
      holiday.isRestricted ? 1 : 0,
      holiday.isBankHoliday ? 1 : 0,
      holiday.goReference,
      holiday.updatedAt,
      holiday.countryCode,
      holiday.district ?? null,
      holiday.officialNotificationUrl,
      holiday.sourceOrganization,
      holiday.publicationDate,
      holiday.verificationStatus,
      holiday.isOptional ? 1 : 0,
      holiday.datasetVersion,
    ],
  );
}

export async function runMigrationsAndSeed(db: DatabaseAdapter): Promise<void> {
  await db.execAsync(INITIAL_SCHEMA_SQL);

  const m1 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 1',
  );
  if (!m1) {
    await db.runAsync('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [
      1,
      new Date().toISOString(),
    ]);
  }

  const m2 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 2',
  );
  if (!m2) {
    await db.execAsync(MIGRATION_002_SQL);
    await db.runAsync('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [
      2,
      new Date().toISOString(),
    ]);
  }

  // Idempotent seed for states
  for (const state of SEED_STATES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO states (code, name_en, name_ta, country_code, is_active, updated_at)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [state.code, state.nameEn, state.nameTa, state.countryCode, new Date().toISOString()],
    );
  }

  // Idempotent validated seed for official India & Tamil Nadu holidays
  for (const holiday of SEED_HOLIDAYS) {
    await upsertHolidayRecord(db, holiday);
  }

  // Track annual official dataset releases
  const now = new Date().toISOString();
  for (const release of INITIAL_DATASET_RELEASES) {
    const count = SEED_HOLIDAYS.filter(
      (h) => h.year === release.year && h.stateCode === release.stateCode,
    ).length;
    await db.runAsync(
      `INSERT OR REPLACE INTO holiday_dataset_releases (
        id, year, state_code, version, source_organization,
        official_notification_url, publication_date, record_count, applied_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        release.id,
        release.year,
        release.stateCode,
        release.version,
        release.sourceOrganization,
        release.officialNotificationUrl,
        release.publicationDate,
        count,
        now,
      ],
    );
  }
}
