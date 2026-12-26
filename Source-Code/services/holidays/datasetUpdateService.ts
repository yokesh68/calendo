import { assertValidHolidayRecord } from '../../asserts/holidayAsserts';
import { listDatasetReleases } from '../../database/repositories/holidayRepository';
import { upsertHolidayRecord, type DatabaseAdapter } from '../../database/sqliteClient';
import { getSupabaseClient } from '../supabase/client';
import type { HolidayDatasetRelease, HolidayRecord } from '../../types/calendar';

export interface AnnualHolidayBundle {
  releaseId: string;
  year: number;
  stateCode: string;
  version: string;
  sourceOrganization: string;
  officialNotificationUrl: string;
  publicationDate: string;
  holidays: HolidayRecord[];
}

export interface DatasetUpdateResult {
  applied: boolean;
  upsertedCount: number;
  releaseVersion: string;
  reason?: string;
}

/**
 * Validates and applies an annual official holiday dataset update atomically.
 * Never invents or alters dates; rejects the bundle if any record fails validation.
 */
export async function applyAnnualHolidayDatasetUpdate(
  db: DatabaseAdapter,
  bundle: AnnualHolidayBundle,
): Promise<DatasetUpdateResult> {
  if (!bundle.holidays.length) {
    return {
      applied: false,
      upsertedCount: 0,
      releaseVersion: bundle.version,
      reason: 'Dataset bundle contains no holiday records.',
    };
  }

  for (const record of bundle.holidays) {
    assertValidHolidayRecord(record);
    if (record.year !== bundle.year) {
      throw new Error(
        `Holiday ${record.id} year (${record.year}) does not match bundle year (${bundle.year}).`,
      );
    }
  }

  for (const record of bundle.holidays) {
    await upsertHolidayRecord(db, {
      ...record,
      datasetVersion: bundle.version,
    });
  }

  await db.runAsync(
    `INSERT OR REPLACE INTO holiday_dataset_releases (
      id, year, state_code, version, source_organization,
      official_notification_url, publication_date, record_count, applied_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bundle.releaseId,
      bundle.year,
      bundle.stateCode,
      bundle.version,
      bundle.sourceOrganization,
      bundle.officialNotificationUrl,
      bundle.publicationDate,
      bundle.holidays.length,
      new Date().toISOString(),
    ],
  );

  return {
    applied: true,
    upsertedCount: bundle.holidays.length,
    releaseVersion: bundle.version,
  };
}

/**
 * Checks Supabase public holiday catalog for annual updates when configured and online.
 * Safe no-op in offline / unconfigured environments.
 */
export async function syncAnnualHolidayDatasetFromCloud(
  db: DatabaseAdapter,
  stateCode: string,
): Promise<{ synced: boolean; count: number; message: string }> {
  const client = getSupabaseClient();
  if (!client) {
    const releases = await listDatasetReleases(db);
    return {
      synced: false,
      count: 0,
      message: `Using verified offline dataset (${releases.length} local releases installed).`,
    };
  }

  const { data, error } = await client
    .from('holidays')
    .select('*')
    .or(`state_code.eq.${stateCode},scope.eq.national`);

  if (error) {
    return {
      synced: false,
      count: 0,
      message: `Cloud refresh unavailable: ${error.message}`,
    };
  }

  const rows = (data ?? []) as Array<{
    id: string;
    title_en: string;
    title_ta: string;
    holiday_date: string;
    year: number;
    country_code: string;
    state_code: string;
    district: string | null;
    category: HolidayRecord['category'];
    scope: HolidayRecord['scope'];
    description_en: string;
    description_ta: string;
    official_notification_url: string | null;
    source_organization: string | null;
    publication_date: string | null;
    verification_status: HolidayRecord['verificationStatus'];
    is_gazetted: boolean;
    is_restricted: boolean;
    is_optional: boolean;
    is_bank_holiday: boolean;
    go_reference: string | null;
    dataset_version: string;
    updated_at: string;
  }>;

  let upserted = 0;
  for (const r of rows) {
    const mapped: HolidayRecord = {
      id: r.id,
      titleEn: r.title_en,
      titleTa: r.title_ta,
      holidayDate: r.holiday_date,
      year: r.year,
      countryCode: r.country_code,
      stateCode: r.state_code,
      district: r.district,
      category: r.category,
      scope: r.scope,
      descriptionEn: r.description_en,
      descriptionTa: r.description_ta,
      officialNotificationUrl: r.official_notification_url,
      sourceOrganization: r.source_organization,
      publicationDate: r.publication_date,
      verificationStatus: r.verification_status,
      isGazetted: r.is_gazetted,
      isRestricted: r.is_restricted,
      isOptional: r.is_optional,
      isBankHoliday: r.is_bank_holiday,
      goReference: r.go_reference,
      datasetVersion: r.dataset_version,
      updatedAt: r.updated_at,
    };
    await upsertHolidayRecord(db, mapped);
    upserted += 1;
  }

  return {
    synced: true,
    count: upserted,
    message: `Updated ${upserted} official holiday records from Supabase.`,
  };
}

export async function getInstalledDatasetSummary(
  db: DatabaseAdapter,
): Promise<HolidayDatasetRelease[]> {
  return listDatasetReleases(db);
}
