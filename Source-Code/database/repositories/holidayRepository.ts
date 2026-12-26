import type {
  HolidayCategory,
  HolidayDatasetRelease,
  HolidayRecord,
  HolidayScope,
  IndianStateInfo,
  VerificationStatus,
} from '../../types/calendar';
import type { DatabaseAdapter } from '../sqliteClient';

interface HolidayRow {
  id: string;
  state_code: string;
  country_code?: string;
  district?: string | null;
  holiday_date: string;
  year: number;
  title_en: string;
  title_ta: string;
  description_en: string;
  description_ta: string;
  category: string;
  scope: string;
  official_notification_url?: string | null;
  source_organization?: string | null;
  publication_date?: string | null;
  verification_status?: string;
  is_gazetted: number;
  is_restricted: number;
  is_optional?: number;
  is_bank_holiday: number;
  go_reference: string | null;
  dataset_version?: string;
  updated_at: string;
}

interface StateRow {
  code: string;
  name_en: string;
  name_ta: string;
  country_code?: string;
}

interface ReleaseRow {
  id: string;
  year: number;
  state_code: string;
  version: string;
  source_organization: string;
  official_notification_url: string;
  publication_date: string;
  record_count: number;
  applied_at: string;
}

function mapHolidayRow(row: HolidayRow): HolidayRecord {
  return {
    id: row.id,
    titleEn: row.title_en,
    titleTa: row.title_ta,
    holidayDate: row.holiday_date,
    year: row.year,
    countryCode: row.country_code ?? 'IN',
    stateCode: row.state_code,
    district: row.district ?? null,
    category: row.category as HolidayCategory,
    scope: row.scope as HolidayScope,
    descriptionEn: row.description_en,
    descriptionTa: row.description_ta,
    officialNotificationUrl: row.official_notification_url ?? null,
    sourceOrganization: row.source_organization ?? null,
    publicationDate: row.publication_date ?? null,
    verificationStatus: (row.verification_status as VerificationStatus) ?? 'verified',
    isGazetted: row.is_gazetted === 1,
    isRestricted: row.is_restricted === 1,
    isOptional: row.is_optional === 1,
    isBankHoliday: row.is_bank_holiday === 1,
    goReference: row.go_reference,
    datasetVersion: row.dataset_version ?? '2026.2',
    updatedAt: row.updated_at,
  };
}

export async function getStateByCode(
  db: DatabaseAdapter,
  stateCode: string,
): Promise<IndianStateInfo> {
  const row = await db.getFirstAsync<StateRow>(
    'SELECT code, name_en, name_ta, country_code FROM states WHERE code = ?',
    [stateCode],
  );
  if (row) {
    return {
      code: row.code,
      nameEn: row.name_en,
      nameTa: row.name_ta,
      countryCode: row.country_code ?? 'IN',
    };
  }
  return { code: stateCode, nameEn: 'Tamil Nadu', nameTa: 'தமிழ்நாடு', countryCode: 'IN' };
}

export async function countHolidaysForYear(
  db: DatabaseAdapter,
  year: number,
  stateCode: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM holidays
     WHERE year = ? AND (state_code = ? OR scope = 'national')
       AND verification_status IN ('verified', 'provisional')`,
    [year, stateCode],
  );
  return row?.cnt ?? 0;
}

export async function getUpcomingHolidays(
  db: DatabaseAdapter,
  fromIsoDate: string,
  stateCode: string,
  limit = 6,
): Promise<HolidayRecord[]> {
  const rows = await db.getAllAsync<HolidayRow>(
    `SELECT * FROM holidays
     WHERE holiday_date >= ? AND (state_code = ? OR scope = 'national')
       AND verification_status IN ('verified', 'provisional')
     ORDER BY holiday_date ASC
     LIMIT ?`,
    [fromIsoDate, stateCode, limit],
  );
  return rows.map(mapHolidayRow);
}

export async function getHolidaysByMonth(
  db: DatabaseAdapter,
  year: number,
  monthOneBased: number,
  stateCode: string,
): Promise<HolidayRecord[]> {
  const prefix = `${year}-${String(monthOneBased).padStart(2, '0')}`;
  const rows = await db.getAllAsync<HolidayRow>(
    `SELECT * FROM holidays
     WHERE holiday_date LIKE ? AND (state_code = ? OR scope = 'national')
     ORDER BY holiday_date ASC`,
    [`${prefix}%`, stateCode],
  );
  return rows.map(mapHolidayRow);
}

export async function getHolidaysByYear(
  db: DatabaseAdapter,
  year: number,
  stateCode: string,
): Promise<HolidayRecord[]> {
  const rows = await db.getAllAsync<HolidayRow>(
    `SELECT * FROM holidays
     WHERE year = ? AND (state_code = ? OR scope = 'national')
     ORDER BY holiday_date ASC`,
    [year, stateCode],
  );
  return rows.map(mapHolidayRow);
}

export async function listAllCatalogHolidays(
  db: DatabaseAdapter,
): Promise<HolidayRecord[]> {
  const rows = await db.getAllAsync<HolidayRow>(
    'SELECT * FROM holidays ORDER BY holiday_date ASC',
  );
  return rows.map(mapHolidayRow);
}

export async function listAvailableStates(
  db: DatabaseAdapter,
): Promise<IndianStateInfo[]> {
  const rows = await db.getAllAsync<StateRow>(
    'SELECT code, name_en, name_ta, country_code FROM states WHERE is_active = 1 ORDER BY code ASC',
  );
  if (rows.length === 0) {
    return [
      { code: 'TN', nameEn: 'Tamil Nadu', nameTa: 'தமிழ்நாடு', countryCode: 'IN' },
      { code: 'IN', nameEn: 'India (Central)', nameTa: 'இந்தியா', countryCode: 'IN' },
    ];
  }
  return rows.map((r) => ({
    code: r.code,
    nameEn: r.name_en,
    nameTa: r.name_ta,
    countryCode: r.country_code ?? 'IN',
  }));
}

export interface HolidayQueryFilter {
  year: number;
  stateCode: string;
  category?: HolidayCategory | 'all';
  verificationFilter?: 'all' | 'confirmed' | 'unverified';
  searchQuery?: string;
}

export async function queryHolidays(
  db: DatabaseAdapter,
  filter: HolidayQueryFilter,
): Promise<HolidayRecord[]> {
  const rows = await db.getAllAsync<HolidayRow>(
    `SELECT * FROM holidays
     WHERE year = ? AND (state_code = ? OR scope = 'national')
     ORDER BY holiday_date ASC`,
    [filter.year, filter.stateCode],
  );

  const q = filter.searchQuery?.trim().toLowerCase() ?? '';
  return rows.map(mapHolidayRow).filter((h) => {
    if (filter.category && filter.category !== 'all') {
      if (filter.category === 'restricted') {
        if (!h.isRestricted && h.category !== 'restricted') return false;
      } else if (filter.category === 'optional') {
        if (!h.isOptional && h.category !== 'optional') return false;
      } else if (filter.category === 'bank') {
        if (!h.isBankHoliday && h.category !== 'bank') return false;
      } else if (h.category !== filter.category) {
        return false;
      }
    }

    if (filter.verificationFilter === 'confirmed') {
      if (h.verificationStatus === 'unverified') return false;
    } else if (filter.verificationFilter === 'unverified') {
      if (h.verificationStatus !== 'unverified') return false;
    }

    if (q) {
      const hay = `${h.titleEn} ${h.titleTa} ${h.descriptionEn} ${h.district ?? ''} ${h.goReference ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function listDatasetReleases(
  db: DatabaseAdapter,
): Promise<HolidayDatasetRelease[]> {
  const rows = await db.getAllAsync<ReleaseRow>(
    `SELECT * FROM holiday_dataset_releases ORDER BY year DESC, state_code ASC`,
  );
  return rows.map((r) => ({
    id: r.id,
    year: r.year,
    stateCode: r.state_code,
    version: r.version,
    sourceOrganization: r.source_organization,
    officialNotificationUrl: r.official_notification_url,
    publicationDate: r.publication_date,
    recordCount: r.record_count,
    appliedAt: r.applied_at,
  }));
}
