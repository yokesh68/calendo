import type { PersonalEventRecord } from '../../types/calendar';
import type { DatabaseAdapter } from '../sqliteClient';

interface EventRow {
  id: string;
  user_id: string;
  linked_holiday_id: string | null;
  title: string;
  notes: string | null;
  location: string | null;
  category: string;
  color_hex: string;
  start_date: string;
  start_time: string | null;
  end_time: string | null;
  is_all_day: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapEventRow(row: EventRow): PersonalEventRecord {
  return {
    id: row.id,
    userId: row.user_id,
    linkedHolidayId: row.linked_holiday_id,
    title: row.title,
    notes: row.notes,
    location: row.location,
    category: row.category,
    colorHex: row.color_hex,
    startDate: row.start_date,
    startTime: row.start_time,
    endTime: row.end_time,
    isAllDay: row.is_all_day === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listEventsForDate(
  db: DatabaseAdapter,
  userId: string,
  isoDate: string,
): Promise<PersonalEventRecord[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT * FROM personal_events
     WHERE user_id = ? AND start_date = ? AND deleted_at IS NULL
     ORDER BY is_all_day DESC, start_time ASC, created_at ASC`,
    [userId, isoDate],
  );
  return rows.map(mapEventRow);
}

export async function listUpcomingEvents(
  db: DatabaseAdapter,
  userId: string,
  fromIsoDate: string,
  limit = 6,
): Promise<PersonalEventRecord[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT * FROM personal_events
     WHERE user_id = ? AND start_date >= ? AND deleted_at IS NULL
     ORDER BY start_date ASC, start_time ASC
     LIMIT ?`,
    [userId, fromIsoDate, limit],
  );
  return rows.map(mapEventRow);
}

export async function listEventsForYear(
  db: DatabaseAdapter,
  userId: string,
  year: number,
): Promise<PersonalEventRecord[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT * FROM personal_events
     WHERE user_id = ? AND start_date LIKE ? AND deleted_at IS NULL
     ORDER BY start_date ASC, start_time ASC`,
    [userId, `${year}-%`],
  );
  return rows.map(mapEventRow);
}

export async function countEventsInMonth(
  db: DatabaseAdapter,
  userId: string,
  year: number,
  monthOneBased: number,
): Promise<number> {
  const prefix = `${year}-${String(monthOneBased).padStart(2, '0')}`;
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM personal_events
     WHERE user_id = ? AND start_date LIKE ? AND deleted_at IS NULL`,
    [userId, `${prefix}%`],
  );
  return row?.cnt ?? 0;
}

export interface CreateEventInput {
  userId: string;
  title: string;
  startDate: string;
  startTime?: string | null;
  location?: string | null;
  notes?: string | null;
  category?: string;
  colorHex?: string;
  isAllDay?: boolean;
  linkedHolidayId?: string | null;
}

export async function createPersonalEvent(
  db: DatabaseAdapter,
  input: CreateEventInput,
): Promise<PersonalEventRecord> {
  const now = new Date().toISOString();
  const id = generateId('evt');
  const isAllDay = input.isAllDay ?? !input.startTime;
  const category = input.category ?? 'personal';
  const colorHex = input.colorHex ?? '#2563EB';

  await db.runAsync(
    `INSERT INTO personal_events (
      id, user_id, linked_holiday_id, title, notes, location, category, color_hex,
      start_date, start_time, end_time, is_all_day, sync_status, deleted_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 'pending', NULL, ?, ?)`,
    [
      id,
      input.userId,
      input.linkedHolidayId ?? null,
      input.title.trim(),
      input.notes?.trim() ?? null,
      input.location?.trim() ?? null,
      category,
      colorHex,
      input.startDate,
      input.startTime ?? null,
      isAllDay ? 1 : 0,
      now,
      now,
    ],
  );

  return {
    id,
    userId: input.userId,
    linkedHolidayId: input.linkedHolidayId ?? null,
    title: input.title.trim(),
    notes: input.notes?.trim() ?? null,
    location: input.location?.trim() ?? null,
    category,
    colorHex,
    startDate: input.startDate,
    startTime: input.startTime ?? null,
    endTime: null,
    isAllDay,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}
