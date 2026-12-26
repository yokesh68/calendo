import { assertAdminAuthorized } from '../../asserts/adminAsserts';
import { assertValidHolidayRecord } from '../../asserts/holidayAsserts';
import {
  appendAuditEntry,
  deleteHolidayById,
  getHolidayById,
  listAllHolidays,
  listAuditEntries,
  listManagedCategories,
  listManagedStates,
  listManagedYears,
  saveManagedCategory,
  saveManagedState,
  saveManagedYear,
} from '../../database/repositories/adminRepository';
import { upsertHolidayRecord, type DatabaseAdapter } from '../../database/sqliteClient';
import type {
  AdminActor,
  DatasetImportError,
  DatasetImportPreview,
  DuplicateMatch,
  HolidayAuditAction,
  HolidayAuditEntityType,
  HolidayAuditEntry,
  ManagedCategory,
  ManagedState,
  ManagedYear,
} from '../../types/admin';
import type {
  HolidayCategory,
  HolidayRecord,
  HolidayScope,
  VerificationStatus,
} from '../../types/calendar';

function generateAuditId(): string {
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function recordAudit(
  db: DatabaseAdapter,
  params: {
    actor: AdminActor;
    entityType: HolidayAuditEntityType;
    entityId: string;
    action: HolidayAuditAction;
    reason: string;
    before: unknown | null;
    after: unknown | null;
  },
): Promise<HolidayAuditEntry> {
  const entry: HolidayAuditEntry = {
    id: generateAuditId(),
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    actorId: params.actor.userId,
    actorEmail: params.actor.email,
    reason: params.reason.trim() || `${params.action} ${params.entityType}`,
    beforeJson: params.before ? JSON.stringify(params.before) : null,
    afterJson: params.after ? JSON.stringify(params.after) : null,
    createdAt: new Date().toISOString(),
  };
  await appendAuditEntry(db, entry);
  return entry;
}

/**
 * Checks existing holidays for exact ID collision, normalized date+state+title match,
 * or same date+state collision.
 */
export function findDuplicateInList(
  incoming: HolidayRecord,
  existingList: HolidayRecord[],
  excludeId?: string,
): DuplicateMatch | null {
  const incomingNorm = normalizeTitle(incoming.titleEn);

  for (const row of existingList) {
    if (excludeId && row.id === excludeId) continue;
    if (row.id === incoming.id) {
      return { reason: 'id_match', existing: row };
    }
    if (
      row.holidayDate === incoming.holidayDate &&
      row.stateCode === incoming.stateCode &&
      normalizeTitle(row.titleEn) === incomingNorm
    ) {
      return { reason: 'date_title_match', existing: row };
    }
    if (
      row.holidayDate === incoming.holidayDate &&
      row.stateCode === incoming.stateCode &&
      row.category === incoming.category
    ) {
      return { reason: 'same_date_state', existing: row };
    }
  }
  return null;
}

export async function detectHolidayDuplicates(
  db: DatabaseAdapter,
  incoming: HolidayRecord,
  excludeId?: string,
): Promise<DuplicateMatch | null> {
  const existing = await listAllHolidays(db);
  return findDuplicateInList(incoming, existing, excludeId);
}

export interface CreateHolidayAdminInput {
  id?: string;
  titleEn: string;
  titleTa: string;
  holidayDate: string;
  countryCode?: string;
  stateCode: string;
  district?: string | null;
  category: HolidayCategory;
  scope: HolidayScope;
  descriptionEn: string;
  descriptionTa?: string;
  officialNotificationUrl: string | null;
  sourceOrganization: string | null;
  publicationDate: string | null;
  verificationStatus: VerificationStatus;
  goReference?: string | null;
  isGazetted?: boolean;
  isRestricted?: boolean;
  isOptional?: boolean;
  isBankHoliday?: boolean;
  datasetVersion?: string;
  allowSameDateCategory?: boolean;
  reason?: string;
}

export async function createOfficialHoliday(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  input: CreateHolidayAdminInput,
): Promise<HolidayRecord> {
  assertAdminAuthorized(actor);

  const year = Number(input.holidayDate.slice(0, 4));
  const slug = input.titleEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const id =
    input.id?.trim() ||
    `${input.stateCode.toLowerCase()}-${input.holidayDate}-${slug || 'holiday'}`;

  const record: HolidayRecord = {
    id,
    titleEn: input.titleEn.trim(),
    titleTa: input.titleTa.trim() || input.titleEn.trim(),
    holidayDate: input.holidayDate.trim(),
    year,
    countryCode: (input.countryCode ?? 'IN').trim(),
    stateCode: input.stateCode.trim().toUpperCase(),
    district: input.district?.trim() || null,
    category: input.category,
    scope: input.scope,
    descriptionEn: input.descriptionEn.trim() || `${input.titleEn.trim()} official holiday`,
    descriptionTa: input.descriptionTa?.trim() || input.titleTa.trim() || input.titleEn.trim(),
    officialNotificationUrl: input.officialNotificationUrl?.trim() || null,
    sourceOrganization: input.sourceOrganization?.trim() || null,
    publicationDate: input.publicationDate?.trim() || null,
    verificationStatus: input.verificationStatus,
    isGazetted: input.isGazetted ?? input.category === 'national',
    isRestricted: input.isRestricted ?? input.category === 'restricted',
    isOptional: input.isOptional ?? (input.category === 'optional' || input.category === 'restricted'),
    isBankHoliday: input.isBankHoliday ?? input.category === 'bank',
    goReference: input.goReference?.trim() || null,
    datasetVersion: input.datasetVersion?.trim() || `${year}.admin`,
    updatedAt: new Date().toISOString(),
  };

  assertValidHolidayRecord(record);

  const dup = await detectHolidayDuplicates(db, record);
  if (dup && !(dup.reason === 'same_date_state' && input.allowSameDateCategory)) {
    throw new Error(
      `Duplicate holiday detected (${dup.reason}): conflicts with "${dup.existing.titleEn}" (${dup.existing.id}) on ${dup.existing.holidayDate}.`,
    );
  }

  await upsertHolidayRecord(db, record);
  await recordAudit(db, {
    actor,
    entityType: 'holiday',
    entityId: record.id,
    action: 'create',
    reason: input.reason ?? 'Created official holiday record',
    before: null,
    after: record,
  });

  return record;
}

export async function updateOfficialHoliday(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  holidayId: string,
  patch: Partial<Omit<HolidayRecord, 'id'>>,
  reason = 'Updated official holiday record',
): Promise<HolidayRecord> {
  assertAdminAuthorized(actor);

  const existing = await getHolidayById(db, holidayId);
  if (!existing) {
    throw new Error(`Holiday "${holidayId}" was not found.`);
  }

  const nextDate = patch.holidayDate ?? existing.holidayDate;
  const nextYear = patch.year ?? Number(nextDate.slice(0, 4));
  const updated: HolidayRecord = {
    ...existing,
    ...patch,
    id: existing.id,
    holidayDate: nextDate,
    year: nextYear,
    updatedAt: new Date().toISOString(),
  };

  assertValidHolidayRecord(updated);

  const dup = await detectHolidayDuplicates(db, updated, existing.id);
  if (dup && dup.reason === 'date_title_match') {
    throw new Error(
      `Duplicate holiday detected: conflicts with "${dup.existing.titleEn}" (${dup.existing.id}).`,
    );
  }

  await upsertHolidayRecord(db, updated);
  await recordAudit(db, {
    actor,
    entityType: 'holiday',
    entityId: updated.id,
    action: 'update',
    reason,
    before: existing,
    after: updated,
  });

  return updated;
}

export async function deleteOfficialHoliday(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  holidayId: string,
  reason = 'Deleted official holiday record',
): Promise<void> {
  assertAdminAuthorized(actor);

  const existing = await getHolidayById(db, holidayId);
  if (!existing) {
    throw new Error(`Holiday "${holidayId}" was not found.`);
  }

  await deleteHolidayById(db, holidayId);
  await recordAudit(db, {
    actor,
    entityType: 'holiday',
    entityId: holidayId,
    action: 'delete',
    reason,
    before: existing,
    after: null,
  });
}

export async function verifyHolidaySource(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  params: {
    holidayId: string;
    verificationStatus: VerificationStatus;
    sourceOrganization: string;
    officialNotificationUrl: string;
    publicationDate: string;
    goReference?: string | null;
    reason?: string;
  },
): Promise<HolidayRecord> {
  assertAdminAuthorized(actor);

  const existing = await getHolidayById(db, params.holidayId);
  if (!existing) {
    throw new Error(`Holiday "${params.holidayId}" was not found.`);
  }

  const verifiedRecord: HolidayRecord = {
    ...existing,
    verificationStatus: params.verificationStatus,
    sourceOrganization: params.sourceOrganization.trim() || null,
    officialNotificationUrl: params.officialNotificationUrl.trim() || null,
    publicationDate: params.publicationDate.trim() || null,
    goReference: params.goReference !== undefined ? params.goReference : existing.goReference,
    updatedAt: new Date().toISOString(),
  };

  assertValidHolidayRecord(verifiedRecord);
  await upsertHolidayRecord(db, verifiedRecord);
  await recordAudit(db, {
    actor,
    entityType: 'holiday',
    entityId: verifiedRecord.id,
    action: 'verify',
    reason: params.reason ?? `Marked verificationStatus=${params.verificationStatus}`,
    before: existing,
    after: verifiedRecord,
  });

  return verifiedRecord;
}

export async function getManagedYears(db: DatabaseAdapter): Promise<ManagedYear[]> {
  return listManagedYears(db);
}

export async function upsertManagedYearAdmin(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  input: { year: number; label: string; isActive: boolean; isDefault: boolean },
  reason = 'Updated managed holiday year',
): Promise<ManagedYear> {
  assertAdminAuthorized(actor);
  if (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100) {
    throw new Error('Year must be an integer between 2000 and 2100.');
  }

  const existingYears = await listManagedYears(db);
  const before = existingYears.find((y) => y.year === input.year) ?? null;
  const next: ManagedYear = {
    year: input.year,
    label: input.label.trim() || `Calendar Year ${input.year}`,
    isActive: input.isActive,
    isDefault: input.isDefault,
    updatedAt: new Date().toISOString(),
  };

  await saveManagedYear(db, next);
  await recordAudit(db, {
    actor,
    entityType: 'year',
    entityId: String(next.year),
    action: 'year_upsert',
    reason,
    before,
    after: next,
  });
  return next;
}

export async function getManagedStates(db: DatabaseAdapter): Promise<ManagedState[]> {
  return listManagedStates(db);
}

export async function upsertManagedStateAdmin(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  input: { code: string; nameEn: string; nameTa: string; countryCode?: string; isActive: boolean },
  reason = 'Updated managed state',
): Promise<ManagedState> {
  assertAdminAuthorized(actor);
  const code = input.code.trim().toUpperCase();
  if (!code || code.length > 5) {
    throw new Error('State code must be 1-5 characters (e.g., TN, KA, KL, IN).');
  }
  if (!input.nameEn.trim()) {
    throw new Error('State English name is required.');
  }

  const existingStates = await listManagedStates(db);
  const before = existingStates.find((s) => s.code === code) ?? null;
  const next: ManagedState = {
    code,
    nameEn: input.nameEn.trim(),
    nameTa: input.nameTa.trim() || input.nameEn.trim(),
    countryCode: (input.countryCode ?? 'IN').trim().toUpperCase(),
    isActive: input.isActive,
    updatedAt: new Date().toISOString(),
  };

  await saveManagedState(db, next);
  await recordAudit(db, {
    actor,
    entityType: 'state',
    entityId: next.code,
    action: 'state_upsert',
    reason,
    before,
    after: next,
  });
  return next;
}

export async function getManagedCategories(db: DatabaseAdapter): Promise<ManagedCategory[]> {
  return listManagedCategories(db);
}

export async function upsertManagedCategoryAdmin(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  input: {
    key: HolidayCategory;
    labelEn: string;
    labelTa: string;
    colorHex: string;
    isActive: boolean;
    sortOrder?: number;
  },
  reason = 'Updated holiday category',
): Promise<ManagedCategory> {
  assertAdminAuthorized(actor);
  if (!input.labelEn.trim()) {
    throw new Error('Category English label is required.');
  }

  const existingCats = await listManagedCategories(db);
  const before = existingCats.find((c) => c.key === input.key) ?? null;
  const next: ManagedCategory = {
    key: input.key,
    labelEn: input.labelEn.trim(),
    labelTa: input.labelTa.trim() || input.labelEn.trim(),
    colorHex: input.colorHex.trim() || '#2563EB',
    isActive: input.isActive,
    sortOrder: input.sortOrder ?? before?.sortOrder ?? existingCats.length + 1,
    updatedAt: new Date().toISOString(),
  };

  await saveManagedCategory(db, next);
  await recordAudit(db, {
    actor,
    entityType: 'category',
    entityId: next.key,
    action: 'category_upsert',
    reason,
    before,
    after: next,
  });
  return next;
}

/**
 * Parses either a JSON array of holiday objects or CSV text
 * (headers: id,titleEn,titleTa,holidayDate,stateCode,category,scope,sourceOrganization,publicationDate,officialNotificationUrl,verificationStatus).
 */
export function parseHolidayDatasetPayload(rawText: string): Array<Partial<HolidayRecord>> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Dataset payload is empty.');
  }
  if (trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error('JSON dataset must be an array of holiday records.');
    }
    return parsed as Array<Partial<HolidayRecord>>;
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV dataset requires a header row and at least one data row.');
  }
  const headers = lines[0]!.split(',').map((h) => h.trim());
  const rows: Array<Partial<HolidayRecord>> = [];
  for (let i = 1; i < lines.length; i += 1) {
    const values = lines[i]!.split(',').map((v) => v.trim());
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] ?? '';
    });
    rows.push({
      id: obj.id,
      titleEn: obj.titleEn,
      titleTa: obj.titleTa,
      holidayDate: obj.holidayDate,
      stateCode: obj.stateCode,
      category: obj.category as HolidayCategory,
      scope: (obj.scope as HolidayScope) || 'state',
      descriptionEn: obj.descriptionEn,
      descriptionTa: obj.descriptionTa,
      sourceOrganization: obj.sourceOrganization || null,
      publicationDate: obj.publicationDate || null,
      officialNotificationUrl: obj.officialNotificationUrl || null,
      verificationStatus: (obj.verificationStatus as VerificationStatus) || 'unverified',
      goReference: obj.goReference || null,
    });
  }
  return rows;
}

export async function previewDatasetImport(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  rawPayload: string | Array<Partial<HolidayRecord>>,
): Promise<DatasetImportPreview> {
  assertAdminAuthorized(actor);

  const items =
    typeof rawPayload === 'string' ? parseHolidayDatasetPayload(rawPayload) : rawPayload;
  const existing = await listAllHolidays(db);
  const workingList = [...existing];

  const validRecords: HolidayRecord[] = [];
  const duplicates: Array<{ incoming: HolidayRecord; match: DuplicateMatch }> = [];
  const errors: DatasetImportError[] = [];

  items.forEach((raw, index) => {
    try {
      const holidayDate = String(raw.holidayDate ?? '').trim();
      const year = raw.year ?? Number(holidayDate.slice(0, 4));
      const stateCode = String(raw.stateCode ?? 'TN').trim().toUpperCase();
      const titleEn = String(raw.titleEn ?? '').trim();
      const slug = titleEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 24);
      const id =
        raw.id?.trim() || `${stateCode.toLowerCase()}-${holidayDate}-${slug || index}`;

      const candidate: HolidayRecord = {
        id,
        titleEn,
        titleTa: String(raw.titleTa ?? titleEn).trim(),
        holidayDate,
        year,
        countryCode: String(raw.countryCode ?? 'IN').trim(),
        stateCode,
        district: raw.district ?? null,
        category: (raw.category ?? 'state') as HolidayCategory,
        scope: (raw.scope ?? 'state') as HolidayScope,
        descriptionEn: String(raw.descriptionEn ?? `${titleEn} official holiday`).trim(),
        descriptionTa: String(raw.descriptionTa ?? raw.titleTa ?? titleEn).trim(),
        officialNotificationUrl: raw.officialNotificationUrl ?? null,
        sourceOrganization: raw.sourceOrganization ?? null,
        publicationDate: raw.publicationDate ?? null,
        verificationStatus: (raw.verificationStatus ?? 'unverified') as VerificationStatus,
        isGazetted: Boolean(raw.isGazetted ?? raw.category === 'national'),
        isRestricted: Boolean(raw.isRestricted ?? raw.category === 'restricted'),
        isOptional: Boolean(
          raw.isOptional ?? (raw.category === 'optional' || raw.category === 'restricted'),
        ),
        isBankHoliday: Boolean(raw.isBankHoliday ?? raw.category === 'bank'),
        goReference: raw.goReference ?? null,
        datasetVersion: raw.datasetVersion ?? `${year}.import`,
        updatedAt: new Date().toISOString(),
      };

      assertValidHolidayRecord(candidate);

      const dup = findDuplicateInList(candidate, workingList);
      if (dup) {
        duplicates.push({ incoming: candidate, match: dup });
      } else {
        validRecords.push(candidate);
        workingList.push(candidate);
      }
    } catch (err) {
      errors.push({
        index,
        id: raw.id,
        error: err instanceof Error ? err.message : 'Invalid holiday row',
      });
    }
  });

  return { validRecords, duplicates, errors };
}

export async function commitDatasetImport(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  preview: DatasetImportPreview,
  options: { replaceDuplicates?: boolean; reason?: string } = {},
): Promise<{ importedCount: number; skippedDuplicates: number }> {
  assertAdminAuthorized(actor);

  const toWrite = options.replaceDuplicates
    ? [...preview.validRecords, ...preview.duplicates.map((d) => d.incoming)]
    : [...preview.validRecords];

  for (const record of toWrite) {
    assertValidHolidayRecord(record);
    await upsertHolidayRecord(db, record);
  }

  await recordAudit(db, {
    actor,
    entityType: 'dataset',
    entityId: `batch-${toWrite[0]?.year ?? 'unknown'}-${Date.now()}`,
    action: 'import',
    reason: options.reason ?? `Imported ${toWrite.length} holiday records`,
    before: null,
    after: {
      importedCount: toWrite.length,
      skippedDuplicates: options.replaceDuplicates ? 0 : preview.duplicates.length,
      errorCount: preview.errors.length,
    },
  });

  return {
    importedCount: toWrite.length,
    skippedDuplicates: options.replaceDuplicates ? 0 : preview.duplicates.length,
  };
}

export async function getAdminAuditHistory(
  db: DatabaseAdapter,
  actor: AdminActor | null | undefined,
  limit = 50,
): Promise<HolidayAuditEntry[]> {
  assertAdminAuthorized(actor);
  return listAuditEntries(db, limit);
}
