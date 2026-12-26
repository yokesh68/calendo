import type { HolidayCategory, HolidayRecord, IndianStateInfo } from './calendar';

export type UserRole = 'guest' | 'user' | 'admin';

export interface AdminActor {
  userId: string;
  email: string | null;
  role: UserRole;
}

export interface ManagedYear {
  year: number;
  label: string;
  isActive: boolean;
  isDefault: boolean;
  updatedAt: string;
}

export interface ManagedState extends IndianStateInfo {
  isActive: boolean;
  updatedAt: string;
}

export interface ManagedCategory {
  key: HolidayCategory;
  labelEn: string;
  labelTa: string;
  colorHex: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export type HolidayAuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'verify'
  | 'import'
  | 'state_upsert'
  | 'year_upsert'
  | 'category_upsert';

export type HolidayAuditEntityType =
  | 'holiday'
  | 'dataset'
  | 'state'
  | 'year'
  | 'category';

export interface HolidayAuditEntry {
  id: string;
  entityType: HolidayAuditEntityType;
  entityId: string;
  action: HolidayAuditAction;
  actorId: string;
  actorEmail: string | null;
  reason: string;
  beforeJson: string | null;
  afterJson: string | null;
  createdAt: string;
}

export interface DuplicateMatch {
  reason: 'id_match' | 'date_title_match' | 'same_date_state';
  existing: HolidayRecord;
}

export interface DatasetImportError {
  index: number;
  id?: string;
  error: string;
}

export interface DatasetImportPreview {
  validRecords: HolidayRecord[];
  duplicates: Array<{ incoming: HolidayRecord; match: DuplicateMatch }>;
  errors: DatasetImportError[];
}
