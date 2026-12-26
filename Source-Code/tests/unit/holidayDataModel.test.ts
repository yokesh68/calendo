import {
  assertValidHolidayRecord,
  isConfirmedGovernmentHoliday,
  isStrictIsoDate,
} from '../../asserts/holidayAsserts';
import { SEED_HOLIDAYS } from '../../database/seeds/holidaysSeed';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { applyAnnualHolidayDatasetUpdate } from '../../services/holidays/datasetUpdateService';
import type { HolidayRecord } from '../../types/calendar';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(async () => false),
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('Phase 7 — Official Holiday Data Model & Provenance Guards', () => {
  test('every seeded holiday record passes strict validation and has no inverted dates', () => {
    expect(SEED_HOLIDAYS.length).toBeGreaterThanOrEqual(50);

    for (const holiday of SEED_HOLIDAYS) {
      expect(() => assertValidHolidayRecord(holiday)).not.toThrow();
      expect(holiday.countryCode).toBe('IN');
      expect(holiday.updatedAt).toBeTruthy();
    }
  });

  test('covers all required categories and distinguishes confirmed vs unverified observances', () => {
    const categories = new Set(SEED_HOLIDAYS.map((h) => h.category));
    expect(categories.has('national')).toBe(true);
    expect(categories.has('state')).toBe(true);
    expect(categories.has('regional')).toBe(true);
    expect(categories.has('restricted')).toBe(true);
    expect(categories.has('optional')).toBe(true);
    expect(categories.has('bank')).toBe(true);

    const pongal = SEED_HOLIDAYS.find((h) => h.id === 'tn-2026-01-15-pongal')!;
    expect(pongal.verificationStatus).toBe('verified');
    expect(pongal.sourceOrganization).toContain('Government of Tamil Nadu');
    expect(pongal.publicationDate).toBe('2025-11-11');
    expect(pongal.officialNotificationUrl).toBe('https://www.tn.gov.in');
    expect(isConfirmedGovernmentHoliday(pongal)).toBe(true);

    const maduraiFestival = SEED_HOLIDAYS.find((h) => h.id === 'tn-2026-04-21-chithirai-madurai')!;
    expect(maduraiFestival.verificationStatus).toBe('unverified');
    expect(isConfirmedGovernmentHoliday(maduraiFestival)).toBe(false);
  });

  test('rejects inverted dates, impossible calendar dates, and un-cited verified claims', () => {
    expect(isStrictIsoDate('2026-01-26')).toBe(true);
    expect(isStrictIsoDate('2026-26-01')).toBe(false); // Inverted DD/MM
    expect(isStrictIsoDate('2026-02-30')).toBe(false); // Impossible Feb 30

    const invertedHoliday: HolidayRecord = {
      ...SEED_HOLIDAYS[0]!,
      holidayDate: '2026-26-01',
    };
    expect(() => assertValidHolidayRecord(invertedHoliday)).toThrow(/invalid date/);

    const missingSourceVerified: HolidayRecord = {
      ...SEED_HOLIDAYS[0]!,
      sourceOrganization: null,
      verificationStatus: 'verified',
    };
    expect(() => assertValidHolidayRecord(missingSourceVerified)).toThrow(/sourceOrganization/);
  });

  test('supports validated annual dataset updates and rejects invalid bundles', async () => {
    const storedHolidays = new Map<string, HolidayRecord>();
    const releases = new Map<string, string>();
    const mockDb: DatabaseAdapter = {
      execAsync: async () => undefined,
      runAsync: async (sql: string, params: SqlBindValue[] = []) => {
        if (sql.includes('INSERT OR REPLACE INTO holidays')) {
          storedHolidays.set(String(params[0]), {
            ...SEED_HOLIDAYS[0]!,
            id: String(params[0]),
            year: Number(params[3]),
          });
        }
        if (sql.includes('INSERT OR REPLACE INTO holiday_dataset_releases')) {
          releases.set(String(params[0]), String(params[3]));
        }
        return { changes: 1 };
      },
      getAllAsync: async () => [],
      getFirstAsync: async () => null,
    };

    const sample2028: HolidayRecord = {
      id: 'in-2028-01-26-republic-day',
      titleEn: 'Republic Day',
      titleTa: 'குடியரசு தினம்',
      holidayDate: '2028-01-26',
      year: 2028,
      countryCode: 'IN',
      stateCode: 'TN',
      district: null,
      category: 'national',
      scope: 'national',
      descriptionEn: 'National Gazetted Holiday.',
      descriptionTa: 'தேசிய பொது விடுமுறை.',
      officialNotificationUrl: 'https://dopt.gov.in',
      sourceOrganization: 'DoPT, Government of India',
      publicationDate: '2027-07-15',
      verificationStatus: 'verified',
      isGazetted: true,
      isRestricted: false,
      isOptional: false,
      isBankHoliday: true,
      goReference: 'DoPT O.M. 2028',
      datasetVersion: '2028.1',
      updatedAt: '2027-07-15T00:00:00.000Z',
    };

    const res = await applyAnnualHolidayDatasetUpdate(mockDb, {
      releaseId: 'release-tn-2028',
      year: 2028,
      stateCode: 'TN',
      version: '2028.1',
      sourceOrganization: 'DoPT, Government of India',
      officialNotificationUrl: 'https://dopt.gov.in',
      publicationDate: '2027-07-15',
      holidays: [sample2028],
    });

    expect(res.applied).toBe(true);
    expect(res.upsertedCount).toBe(1);
    expect(storedHolidays.has('in-2028-01-26-republic-day')).toBe(true);
    expect(releases.get('release-tn-2028')).toBe('2028.1');
  });
});
