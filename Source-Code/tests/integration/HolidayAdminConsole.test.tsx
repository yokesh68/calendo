import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { HolidayAdminConsole } from '../../features/admin/HolidayAdminConsole';
import { createDefaultGuestProfile } from '../../services/storage/profileStorage';
import type { HolidayAuditEntry, ManagedCategory, ManagedState, ManagedYear } from '../../types/admin';
import type { AuthSessionState, UserProfile } from '../../types/auth';
import type { HolidayRecord } from '../../types/calendar';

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

function makeConsoleDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const states = new Map<string, ManagedState>();
  const years = new Map<number, ManagedYear>();
  const categories = new Map<string, ManagedCategory>();
  const holidays = new Map<string, HolidayRecord>();
  const audits: HolidayAuditEntry[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) migrations.add(Number(params[0]));
      if (sql.includes('INTO states')) {
        const code = String(params[0]);
        states.set(code, {
          code,
          nameEn: String(params[1]),
          nameTa: String(params[2]),
          countryCode: String(params[3] ?? 'IN'),
          isActive: true,
          updatedAt: new Date().toISOString(),
        });
      }
      if (sql.includes('INTO holiday_years')) {
        const year = Number(params[0]);
        years.set(year, {
          year,
          label: String(params[1]),
          isActive: Number(params[2]) === 1,
          isDefault: Number(params[3]) === 1,
          updatedAt: String(params[4]),
        });
      }
      if (sql.includes('INTO holiday_categories')) {
        const key = String(params[0]) as ManagedCategory['key'];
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
      if (sql.includes('INSERT INTO holiday_audit_logs')) {
        audits.unshift({
          id: String(params[0]),
          entityType: String(params[1]) as HolidayAuditEntry['entityType'],
          entityId: String(params[2]),
          action: String(params[3]) as HolidayAuditEntry['action'],
          actorId: String(params[4]),
          actorEmail: params[5] ? String(params[5]) : null,
          reason: String(params[6]),
          beforeJson: null,
          afterJson: null,
          createdAt: String(params[9]),
        });
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = sql.includes('version = 3') ? 3 : sql.includes('version = 2') ? 2 : 1;
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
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

describe('HolidayAdminConsole Protected UI', () => {
  test('denies access to guest and standard users with 403 gate', async () => {
    const db = makeConsoleDb();
    const { findByTestId, queryByText } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <HolidayAdminConsole onBack={jest.fn()} onOpenLogin={jest.fn()} />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    expect(await findByTestId('admin-protected-gate')).toBeTruthy();
    expect(queryByText('+ New Holiday')).toBeNull();
  });

  test('allows authorized admin to create official holiday and view change history', async () => {
    const db = makeConsoleDb();
    const adminSession: AuthSessionState = {
      mode: 'authenticated',
      role: 'admin',
      userId: 'admin-001',
      email: 'admin@calendo.gov.in',
      expiresAt: null,
      lastSyncedAt: null,
    };
    const adminProfile: UserProfile = {
      ...createDefaultGuestProfile(),
      id: 'admin-001',
      displayName: 'Calendo Admin',
      email: 'admin@calendo.gov.in',
      isGuest: false,
    };

    const { findByText, getByText, getByPlaceholderText } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider initialSession={adminSession} initialProfile={adminProfile}>
            <HolidayAdminConsole onBack={jest.fn()} onOpenLogin={jest.fn()} />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    expect(await findByText('+ New Holiday')).toBeTruthy();
    await fireEvent.press(getByText('+ New Holiday'));

    await fireEvent.changeText(getByPlaceholderText('Pongal'), 'Special State Holiday');
    await fireEvent.changeText(getByPlaceholderText('தைப் பொங்கல்'), 'சிறப்பு அரசு விடுமுறை');
    await fireEvent.changeText(getByPlaceholderText('2027-01-15'), '2027-06-03');
    await fireEvent.press(getByText('Publish'));

    expect(await findByText('Special State Holiday')).toBeTruthy();

    await fireEvent.press(getByText('History'));
    expect(await findByText('CREATE')).toBeTruthy();
  });
});
