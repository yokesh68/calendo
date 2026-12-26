import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { HolidaysDirectory } from '../../features/holidays/HolidaysDirectory';
import type { ManagedState, ManagedYear } from '../../types/admin';
import type { HolidayDatasetRelease, HolidayRecord } from '../../types/calendar';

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

function makeHolidayDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const states = new Map<string, ManagedState>();
  const years = new Map<number, ManagedYear>();
  const holidays = new Map<string, HolidayRecord>();
  const releases = new Map<string, HolidayDatasetRelease>();

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) {
        migrations.add(Number(params[0]));
      }
      if (sql.includes('INTO states')) {
        const code = String(params[0]);
        if (!states.has(code)) {
          states.set(code, {
            code,
            nameEn: String(params[1]),
            nameTa: String(params[2]),
            countryCode: String(params[3] ?? 'IN'),
            isActive: true,
            updatedAt: String(params[4]),
          });
        }
      }
      if (sql.includes('INTO holiday_years')) {
        const year = Number(params[0]);
        if (!years.has(year)) {
          years.set(year, {
            year,
            label: String(params[1]),
            isActive: Number(params[2]) === 1,
            isDefault: Number(params[3]) === 1,
            updatedAt: String(params[4]),
          });
        }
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
      if (sql.includes('INSERT OR REPLACE INTO holiday_dataset_releases')) {
        const id = String(params[0]);
        releases.set(id, {
          id,
          year: Number(params[1]),
          stateCode: String(params[2]),
          version: String(params[3]),
          sourceOrganization: String(params[4]),
          officialNotificationUrl: String(params[5]),
          publicationDate: String(params[6]),
          recordCount: Number(params[7]),
          appliedAt: String(params[8]),
        });
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = sql.includes('version = 3') ? 3 : sql.includes('version = 2') ? 2 : 1;
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string): Promise<T[]> => {
      if (sql.includes('FROM holidays')) {
        return [...holidays.values()]
          .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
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
      if (sql.includes('FROM holiday_years')) {
        return [...years.values()].map((y) => ({
          year: y.year,
          label: y.label,
          is_active: y.isActive ? 1 : 0,
          is_default: y.isDefault ? 1 : 0,
          updated_at: y.updatedAt,
        })) as unknown as T[];
      }
      if (sql.includes('FROM states')) {
        return [...states.values()].map((s) => ({
          code: s.code,
          name_en: s.nameEn,
          name_ta: s.nameTa,
          country_code: s.countryCode,
          is_active: s.isActive ? 1 : 0,
          updated_at: s.updatedAt,
        })) as unknown as T[];
      }
      if (sql.includes('FROM holiday_dataset_releases')) {
        return [...releases.values()].map((r) => ({
          id: r.id,
          year: r.year,
          state_code: r.stateCode,
          version: r.version,
          source_organization: r.sourceOrganization,
          official_notification_url: r.officialNotificationUrl,
          publication_date: r.publicationDate,
          record_count: r.recordCount,
          applied_at: r.appliedAt,
        })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('HolidaysDirectory Integration (Phase 9)', () => {
  test('renders card metadata, filters by month/category/verification, switches Live vs Grouped Monthly view, and opens official source sheet', async () => {
    const db = makeHolidayDb();
    const {
      findByText,
      findByTestId,
      getAllByText,
      getByText,
      getByPlaceholderText,
      queryByText,
    } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <HolidaysDirectory />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    // Live View renders cards with date, name, category, applicable region, and verification status
    expect(await findByTestId('directory-live-view')).toBeTruthy();
    expect(await findByText('Pongal')).toBeTruthy();
    expect(getByText('2026-01-15 · Thu')).toBeTruthy();
    expect(getAllByText('Tamil Nadu (Statewide)').length).toBeGreaterThanOrEqual(1);
    expect(getAllByText('Verified Govt').length).toBeGreaterThanOrEqual(1);

    // Switch to Grouped Monthly View
    await fireEvent.press(getByText('Grouped Monthly'));
    expect(await findByTestId('directory-monthly-grouped-view')).toBeTruthy();
    expect(getByText('January 2026')).toBeTruthy();

    // Switch back to Live View & test Month filter
    await fireEvent.press(getByText('Live View'));
    await fireEvent.press(getByText('Dec'));
    expect(await findByText('Christmas')).toBeTruthy();
    expect(queryByText('Pongal')).toBeNull();
    await fireEvent.press(getByText('All Months'));

    // Filter to Unverified / Cultural observances
    await fireEvent.press(getByText('Unverified / Cultural'));
    expect(await findByText('Chithirai Thiruvizha (Madurai Regional Observance)')).toBeTruthy();
    expect(queryByText('Pongal')).toBeNull();

    // Switch to Confirmed Govt and search Pongal
    await fireEvent.press(getByText('Confirmed Govt'));
    await fireEvent.changeText(
      getByPlaceholderText('Search Pongal, Republic Day, பொங்கல்...'),
      'Pongal',
    );
    expect(await findByText('Pongal')).toBeTruthy();

    // Tap Pongal card to open Authoritative Metadata sheet
    await fireEvent.press(getByText('Pongal'));
    expect(await findByText('AUTHORITATIVE METADATA')).toBeTruthy();
    expect(getByText(/G\.O\.\(Ms\.\) No\. 708/)).toBeTruthy();
    expect(getByText('Open Official Source')).toBeTruthy();
  });
});
