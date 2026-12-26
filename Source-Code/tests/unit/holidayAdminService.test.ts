import { AdminAuthorizationError } from '../../asserts/adminAsserts';
import { runMigrationsAndSeed, type DatabaseAdapter, type SqlBindValue } from '../../database/sqliteClient';
import {
  commitDatasetImport,
  createOfficialHoliday,
  deleteOfficialHoliday,
  getAdminAuditHistory,
  getManagedCategories,
  getManagedStates,
  getManagedYears,
  previewDatasetImport,
  updateOfficialHoliday,
  upsertManagedCategoryAdmin,
  upsertManagedStateAdmin,
  upsertManagedYearAdmin,
  verifyHolidaySource,
} from '../../services/admin/holidayAdminService';
import type {
  AdminActor,
  HolidayAuditEntry,
  ManagedCategory,
  ManagedState,
  ManagedYear,
} from '../../types/admin';
import type { HolidayRecord } from '../../types/calendar';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

function makeAdminTestDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const states = new Map<string, ManagedState>();
  const years = new Map<number, ManagedYear>();
  const categories = new Map<string, ManagedCategory>();
  const holidays = new Map<string, HolidayRecord>();
  const audits: HolidayAuditEntry[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) {
        migrations.add(Number(params[0]));
        return { changes: 1 };
      }
      if (sql.includes('INSERT OR IGNORE INTO states') || sql.includes('INSERT OR REPLACE INTO states')) {
        const code = String(params[0]);
        if (sql.includes('INSERT OR REPLACE') || !states.has(code)) {
          states.set(code, {
            code,
            nameEn: String(params[1]),
            nameTa: String(params[2]),
            countryCode: String(params[3] ?? 'IN'),
            isActive: sql.includes('INSERT OR IGNORE') ? true : Number(params[4]) === 1,
            updatedAt: String(params[sql.includes('INSERT OR IGNORE') ? 4 : 5]),
          });
        }
        return { changes: 1 };
      }
      if (sql.includes('UPDATE holiday_years SET is_default = 0')) {
        const exceptYear = Number(params[0]);
        for (const [k, v] of years.entries()) {
          if (k !== exceptYear) years.set(k, { ...v, isDefault: false });
        }
        return { changes: 1 };
      }
      if (sql.includes('INTO holiday_years')) {
        const year = Number(params[0]);
        if (sql.includes('INSERT OR REPLACE') || !years.has(year)) {
          years.set(year, {
            year,
            label: String(params[1]),
            isActive: Number(params[2]) === 1,
            isDefault: Number(params[3]) === 1,
            updatedAt: String(params[4]),
          });
        }
        return { changes: 1 };
      }
      if (sql.includes('INTO holiday_categories')) {
        const key = String(params[0]) as ManagedCategory['key'];
        if (sql.includes('INSERT OR REPLACE') || !categories.has(key)) {
          categories.set(key, {
            key,
            labelEn: String(params[1]),
            labelTa: String(params[2]),
            colorHex: String(params[3]),
            isActive: Number(params[4]) === 1,
            sortOrder: Number(params[5]),
            updatedAt: String(params[6]),
          });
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
      if (sql.includes('DELETE FROM holidays WHERE id = ?')) {
        const deleted = holidays.delete(String(params[0]));
        return { changes: deleted ? 1 : 0 };
      }
      if (sql.includes('INSERT INTO holiday_audit_logs')) {
        audits.unshift({
          id: String(params[0]),
          entityType: String(params[1]) as HolidayAuditEntry['entityType'],
          entityId: String(params[2]),
          action: String(params[3]) as HolidayAuditEntry['action'],
          actorId: String(params[4]),
          actorEmail: params[5] ? String(params[5]) : null,
          reason: String(params[6]),
          beforeJson: params[7] ? String(params[7]) : null,
          afterJson: params[8] ? String(params[8]) : null,
          createdAt: String(params[9]),
        });
        return { changes: 1 };
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = sql.includes('version = 3') ? 3 : sql.includes('version = 2') ? 2 : 1;
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      if (sql.includes('FROM holidays WHERE id = ?')) {
        const h = holidays.get(String(params[0]));
        if (!h) return null;
        return {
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
        } as unknown as T;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string): Promise<T[]> => {
      if (sql.includes('FROM holidays')) {
        return [...holidays.values()].map((h) => ({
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
      if (sql.includes('FROM holiday_categories')) {
        return [...categories.values()].map((c) => ({
          key: c.key,
          label_en: c.labelEn,
          label_ta: c.labelTa,
          color_hex: c.colorHex,
          is_active: c.isActive ? 1 : 0,
          sort_order: c.sortOrder,
          updated_at: c.updatedAt,
        })) as unknown as T[];
      }
      if (sql.includes('FROM holiday_audit_logs')) {
        return audits.map((a) => ({
          id: a.id,
          entity_type: a.entityType,
          entity_id: a.entityId,
          action: a.action,
          actor_id: a.actorId,
          actor_email: a.actorEmail,
          reason: a.reason,
          before_json: a.beforeJson,
          after_json: a.afterJson,
          created_at: a.createdAt,
        })) as unknown as T[];
      }
      return [];
    },
  };
}

const ADMIN_ACTOR: AdminActor = {
  userId: 'admin-001',
  email: 'admin@calendo.gov.in',
  role: 'admin',
};

const REGULAR_USER: AdminActor = {
  userId: 'user-123',
  email: 'citizen@example.com',
  role: 'user',
};

const GUEST_ACTOR: AdminActor = {
  userId: 'guest',
  email: null,
  role: 'guest',
};

describe('Phase 8 — Holiday Admin Backend & Protected Workflow', () => {
  test('blocks guest and non-admin users from publishing, editing, deleting, or auditing', async () => {
    const db = makeAdminTestDb();
    await runMigrationsAndSeed(db);

    await expect(
      createOfficialHoliday(db, GUEST_ACTOR, {
        titleEn: 'Unauthorized Holiday',
        titleTa: 'அனுமதியற்றது',
        holidayDate: '2027-07-01',
        stateCode: 'TN',
        category: 'state',
        scope: 'state',
        descriptionEn: 'Should fail',
        officialNotificationUrl: null,
        sourceOrganization: null,
        publicationDate: null,
        verificationStatus: 'unverified',
      }),
    ).rejects.toThrow(AdminAuthorizationError);

    await expect(
      updateOfficialHoliday(db, REGULAR_USER, 'tn-2026-01-15-pongal', { titleEn: 'Hacked' }),
    ).rejects.toThrow(AdminAuthorizationError);

    await expect(
      deleteOfficialHoliday(db, REGULAR_USER, 'tn-2026-01-15-pongal'),
    ).rejects.toThrow(AdminAuthorizationError);

    await expect(getAdminAuditHistory(db, REGULAR_USER)).rejects.toThrow(AdminAuthorizationError);
  });

  test('supports admin holiday CRUD, duplicate detection, source verification, and change history', async () => {
    const db = makeAdminTestDb();
    await runMigrationsAndSeed(db);

    // 1. Create unverified regional holiday
    const created = await createOfficialHoliday(db, ADMIN_ACTOR, {
      titleEn: 'Kanyakumari District Local Holiday',
      titleTa: 'கன்னியாகுமரி மாவட்ட உள்ளூர் விடுமுறை',
      holidayDate: '2027-03-01',
      stateCode: 'TN',
      district: 'Kanyakumari',
      category: 'regional',
      scope: 'regional',
      descriptionEn: 'District festival holiday pending official gazette link.',
      officialNotificationUrl: null,
      sourceOrganization: null,
      publicationDate: null,
      verificationStatus: 'unverified',
      reason: 'Initial regional entry',
    });
    expect(created.verificationStatus).toBe('unverified');

    // 2. Duplicate detection rejects duplicate on same date/title
    await expect(
      createOfficialHoliday(db, ADMIN_ACTOR, {
        titleEn: 'Kanyakumari District Local Holiday',
        titleTa: 'கன்னியாகுமரி',
        holidayDate: '2027-03-01',
        stateCode: 'TN',
        category: 'regional',
        scope: 'regional',
        descriptionEn: 'Duplicate',
        officialNotificationUrl: null,
        sourceOrganization: null,
        publicationDate: null,
        verificationStatus: 'unverified',
      }),
    ).rejects.toThrow(/Duplicate holiday detected/);

    // 3. Edit holiday
    const edited = await updateOfficialHoliday(
      db,
      ADMIN_ACTOR,
      created.id,
      { titleEn: 'Mandaikadu Bhagavathi Amman Festival' },
      'Clarified official festival title',
    );
    expect(edited.titleEn).toBe('Mandaikadu Bhagavathi Amman Festival');

    // 4. Verify source provenance
    const verified = await verifyHolidaySource(db, ADMIN_ACTOR, {
      holidayId: created.id,
      verificationStatus: 'verified',
      sourceOrganization: 'District Collectorate, Kanyakumari',
      officialNotificationUrl: 'https://kanniyakumari.nic.in',
      publicationDate: '2027-02-15',
      goReference: 'Collector Proc. 2027/01',
    });
    expect(verified.verificationStatus).toBe('verified');
    expect(verified.publicationDate).toBe('2027-02-15');

    // 5. Delete holiday
    await deleteOfficialHoliday(db, ADMIN_ACTOR, created.id, 'Superseded by updated order');

    // 6. Verify immutable audit history recorded all 4 actions
    const logs = await getAdminAuditHistory(db, ADMIN_ACTOR);
    expect(logs.map((l) => l.action)).toEqual(['delete', 'verify', 'update', 'create']);
    expect(logs[0]!.actorEmail).toBe('admin@calendo.gov.in');
  });

  test('manages years, states, categories, and CSV/JSON dataset import with duplicate & error checks', async () => {
    const db = makeAdminTestDb();
    await runMigrationsAndSeed(db);

    await upsertManagedYearAdmin(db, ADMIN_ACTOR, {
      year: 2028,
      label: 'Calendar Year 2028',
      isActive: true,
      isDefault: true,
    });
    const years = await getManagedYears(db);
    expect(years.find((y) => y.year === 2028)?.isDefault).toBe(true);
    expect(years.find((y) => y.year === 2026)?.isDefault).toBe(false);

    await upsertManagedStateAdmin(db, ADMIN_ACTOR, {
      code: 'KA',
      nameEn: 'Karnataka',
      nameTa: 'கர்நாடகா',
      isActive: true,
    });
    const states = await getManagedStates(db);
    expect(states.some((s) => s.code === 'KA')).toBe(true);

    await upsertManagedCategoryAdmin(db, ADMIN_ACTOR, {
      key: 'regional',
      labelEn: 'District / Regional Holiday',
      labelTa: 'மாவட்ட விடுமுறை',
      colorHex: '#7C3AED',
      isActive: true,
    });
    const cats = await getManagedCategories(db);
    expect(cats.find((c) => c.key === 'regional')?.labelEn).toBe('District / Regional Holiday');

    const csvPayload = [
      'id,titleEn,titleTa,holidayDate,stateCode,category,scope,sourceOrganization,publicationDate,officialNotificationUrl,verificationStatus',
      'tn-2026-01-15-pongal,Pongal,தைப் பொங்கல்,2026-01-15,TN,state,state,TN Govt,2025-11-11,https://www.tn.gov.in,verified',
      'ka-2028-11-01-rajyotsava,Kannada Rajyotsava,கன்னட ராஜ்யோத்சவா,2028-11-01,KA,state,state,Govt of Karnataka,2027-11-15,https://karnataka.gov.in,verified',
      'bad-date-row,Bad Row,தவறு,2028-31-01,KA,state,state,Govt,2027-11-15,https://karnataka.gov.in,verified',
    ].join('\n');

    const preview = await previewDatasetImport(db, ADMIN_ACTOR, csvPayload);
    expect(preview.validRecords).toHaveLength(1);
    expect(preview.duplicates).toHaveLength(1);
    expect(preview.errors).toHaveLength(1);

    const committed = await commitDatasetImport(db, ADMIN_ACTOR, preview);
    expect(committed.importedCount).toBe(1);
    expect(committed.skippedDuplicates).toBe(1);
  });
});
