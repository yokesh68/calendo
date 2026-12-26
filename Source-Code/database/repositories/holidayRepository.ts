import type { HolidayCategory, HolidayRecord, HolidayScope, IndianStateInfo } from '../../types/calendar';
import type { DatabaseAdapter } from '../sqliteClient';

interface HolidayRow {
  id: string;
  state_code: string;
  holiday_date: string;
  year: number;
  title_en: string;
  title_ta: string;
  description_en: string;
  description_ta: string;
  category: string;
  scope: string;
  is_gazetted: number;
  is_restricted: number;
  is_bank_holiday: number;
  go_reference: string | null;
  updated_at: string;
}

interface StateRow {
  code: string;
  name_en: string;
  name_ta: string;
}

function mapHolidayRow(row: HolidayRow): HolidayRecord {
  return {
    id: row.id,
    stateCode: row.state_code,
    holidayDate: row.holiday_date,
    year: row.year,
    titleEn: row.title_en,
    titleTa: row.title_ta,
    descriptionEn: row.description_en,
    descriptionTa: row.description_ta,
    category: row.category as HolidayCategory,
    scope: row.scope as HolidayScope,
    isGazetted: row.is_gazetted === 1,
    isRestricted: row.is_restricted === 1,
    isBankHoliday: row.is_bank_holiday === 1,
    goReference: row.go_reference,
    updatedAt: row.updated_at,
  };
}

export async function getStateByCode(
  db: DatabaseAdapter,
  stateCode: string,
): Promise<IndianStateInfo> {
  const row = await db.getFirstAsync<StateRow>(
    'SELECT code, name_en, name_ta FROM states WHERE code = ?',
    [stateCode],
  );
  if (row) {
    return { code: row.code, nameEn: row.name_en, nameTa: row.name_ta };
  }
  return { code: stateCode, nameEn: 'Tamil Nadu', nameTa: 'தமிழ்நாடு' };
}

export async function countHolidaysForYear(
  db: DatabaseAdapter,
  year: number,
  stateCode: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM holidays
     WHERE year = ? AND (state_code = ? OR scope = 'national')`,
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
