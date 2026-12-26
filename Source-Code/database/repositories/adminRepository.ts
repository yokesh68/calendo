import type {
  HolidayAuditAction,
  HolidayAuditEntityType,
  HolidayAuditEntry,
  ManagedCategory,
  ManagedState,
  ManagedYear,
} from '../../types/admin';
import type { HolidayCategory, HolidayRecord, HolidayScope, VerificationStatus } from '../../types/calendar';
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

interface YearRow {
  year: number;
  label: string;
  is_active: number;
  is_default: number;
  updated_at: string;
}

interface StateRow {
  code: string;
  name_en: string;
  name_ta: string;
  country_code: string;
  is_active: number;
  updated_at: string;
}

interface CategoryRow {
  key: string;
  label_en: string;
  label_ta: string;
  color_hex: string;
  is_active: number;
  sort_order: number;
  updated_at: string;
}

interface AuditRow {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor_id: string;
  actor_email: string | null;
  reason: string;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
}

function mapHoliday(row: HolidayRow): HolidayRecord {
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

export async function getHolidayById(
  db: DatabaseAdapter,
  id: string,
): Promise<HolidayRecord | null> {
  const row = await db.getFirstAsync<HolidayRow>('SELECT * FROM holidays WHERE id = ?', [id]);
  return row ? mapHoliday(row) : null;
}

export async function listAllHolidays(db: DatabaseAdapter): Promise<HolidayRecord[]> {
  const rows = await db.getAllAsync<HolidayRow>(
    'SELECT * FROM holidays ORDER BY holiday_date ASC',
  );
  return rows.map(mapHoliday);
}

export async function deleteHolidayById(db: DatabaseAdapter, id: string): Promise<number> {
  const res = await db.runAsync('DELETE FROM holidays WHERE id = ?', [id]);
  return res.changes;
}

export async function listManagedYears(db: DatabaseAdapter): Promise<ManagedYear[]> {
  const rows = await db.getAllAsync<YearRow>(
    'SELECT * FROM holiday_years ORDER BY year DESC',
  );
  return rows.map((r) => ({
    year: r.year,
    label: r.label,
    isActive: r.is_active === 1,
    isDefault: r.is_default === 1,
    updatedAt: r.updated_at,
  }));
}

export async function saveManagedYear(db: DatabaseAdapter, yr: ManagedYear): Promise<void> {
  if (yr.isDefault) {
    await db.runAsync('UPDATE holiday_years SET is_default = 0 WHERE year != ?', [yr.year]);
  }
  await db.runAsync(
    `INSERT OR REPLACE INTO holiday_years (year, label, is_active, is_default, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
    [yr.year, yr.label, yr.isActive ? 1 : 0, yr.isDefault ? 1 : 0, yr.updatedAt],
  );
}

export async function listManagedStates(db: DatabaseAdapter): Promise<ManagedState[]> {
  const rows = await db.getAllAsync<StateRow>('SELECT * FROM states ORDER BY code ASC');
  return rows.map((r) => ({
    code: r.code,
    nameEn: r.name_en,
    nameTa: r.name_ta,
    countryCode: r.country_code,
    isActive: r.is_active === 1,
    updatedAt: r.updated_at,
  }));
}

export async function saveManagedState(db: DatabaseAdapter, state: ManagedState): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO states (code, name_en, name_ta, country_code, is_active, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      state.code,
      state.nameEn,
      state.nameTa,
      state.countryCode,
      state.isActive ? 1 : 0,
      state.updatedAt,
    ],
  );
}

export async function listManagedCategories(db: DatabaseAdapter): Promise<ManagedCategory[]> {
  const rows = await db.getAllAsync<CategoryRow>(
    'SELECT * FROM holiday_categories ORDER BY sort_order ASC, key ASC',
  );
  return rows.map((r) => ({
    key: r.key as HolidayCategory,
    labelEn: r.label_en,
    labelTa: r.label_ta,
    colorHex: r.color_hex,
    isActive: r.is_active === 1,
    sortOrder: r.sort_order,
    updatedAt: r.updated_at,
  }));
}

export async function saveManagedCategory(
  db: DatabaseAdapter,
  category: ManagedCategory,
): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO holiday_categories (key, label_en, label_ta, color_hex, is_active, sort_order, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      category.key,
      category.labelEn,
      category.labelTa,
      category.colorHex,
      category.isActive ? 1 : 0,
      category.sortOrder,
      category.updatedAt,
    ],
  );
}

export async function appendAuditEntry(
  db: DatabaseAdapter,
  entry: HolidayAuditEntry,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO holiday_audit_logs (
      id, entity_type, entity_id, action, actor_id, actor_email,
      reason, before_json, after_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.entityType,
      entry.entityId,
      entry.action,
      entry.actorId,
      entry.actorEmail,
      entry.reason,
      entry.beforeJson,
      entry.afterJson,
      entry.createdAt,
    ],
  );
}

export async function listAuditEntries(
  db: DatabaseAdapter,
  limit = 50,
): Promise<HolidayAuditEntry[]> {
  const rows = await db.getAllAsync<AuditRow>(
    'SELECT * FROM holiday_audit_logs ORDER BY created_at DESC LIMIT ?',
    [limit],
  );
  return rows.map((r) => ({
    id: r.id,
    entityType: r.entity_type as HolidayAuditEntityType,
    entityId: r.entity_id,
    action: r.action as HolidayAuditAction,
    actorId: r.actor_id,
    actorEmail: r.actor_email,
    reason: r.reason,
    beforeJson: r.before_json,
    afterJson: r.after_json,
    createdAt: r.created_at,
  }));
}
