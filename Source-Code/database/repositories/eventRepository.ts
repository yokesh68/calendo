import type { EventRepeatFrequency, PersonalEventRecord } from '../../types/calendar';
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
  end_date?: string | null;
  start_time: string | null;
  end_time: string | null;
  is_all_day: number;
  reminder_minutes?: number | null;
  repeat_frequency?: string | null;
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
    endDate: row.end_date ?? row.start_date,
    startTime: row.start_time,
    endTime: row.end_time,
    isAllDay: row.is_all_day === 1,
    reminderMinutes: row.reminder_minutes ?? null,
    repeatFrequency: (row.repeat_frequency as EventRepeatFrequency) ?? 'none',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getPersonalEventById(
  db: DatabaseAdapter,
  eventId: string,
): Promise<PersonalEventRecord | null> {
  const row = await db.getFirstAsync<EventRow>(
    'SELECT * FROM personal_events WHERE id = ? AND deleted_at IS NULL',
    [eventId],
  );
  return row ? mapEventRow(row) : null;
}

export async function listAllPersonalEvents(
  db: DatabaseAdapter,
  userId: string,
): Promise<PersonalEventRecord[]> {
  const rows = await db.getAllAsync<EventRow>(
    `SELECT * FROM personal_events
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY start_date ASC, is_all_day DESC, start_time ASC, created_at DESC`,
    [userId],
  );
  return rows.map(mapEventRow);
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
     WHERE user_id = ? AND deleted_at IS NULL
       AND (start_date LIKE ? OR end_date LIKE ? OR repeat_frequency != 'none')
     ORDER BY start_date ASC, start_time ASC`,
    [userId, `${year}-%`, `${year}-%`],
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
  endDate?: string;
  startTime?: string | null;
  endTime?: string | null;
  location?: string | null;
  notes?: string | null;
  category?: string;
  colorHex?: string;
  isAllDay?: boolean;
  reminderMinutes?: number | null;
  repeatFrequency?: EventRepeatFrequency;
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
  const endDate = input.endDate?.trim() || input.startDate;
  const reminderMinutes = input.reminderMinutes ?? null;
  const repeatFrequency: EventRepeatFrequency = input.repeatFrequency ?? 'none';

  await db.runAsync(
    `INSERT INTO personal_events (
      id, user_id, linked_holiday_id, title, notes, location, category, color_hex,
      start_date, end_date, start_time, end_time, is_all_day, reminder_minutes, repeat_frequency,
      sync_status, deleted_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, ?)`,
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
      endDate,
      isAllDay ? null : (input.startTime ?? null),
      isAllDay ? null : (input.endTime ?? null),
      isAllDay ? 1 : 0,
      reminderMinutes,
      repeatFrequency,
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
    endDate,
    startTime: isAllDay ? null : (input.startTime ?? null),
    endTime: isAllDay ? null : (input.endTime ?? null),
    isAllDay,
    reminderMinutes,
    repeatFrequency,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export async function updatePersonalEvent(
  db: DatabaseAdapter,
  eventId: string,
  patch: Partial<Omit<CreateEventInput, 'userId'>>,
): Promise<PersonalEventRecord> {
  const existing = await getPersonalEventById(db, eventId);
  if (!existing) {
    throw new Error(`Personal event "${eventId}" not found.`);
  }

  const now = new Date().toISOString();
  const nextIsAllDay = patch.isAllDay ?? existing.isAllDay;
  const next: PersonalEventRecord = {
    ...existing,
    title: patch.title !== undefined ? patch.title.trim() : existing.title,
    notes: patch.notes !== undefined ? (patch.notes?.trim() ?? null) : existing.notes,
    location: patch.location !== undefined ? (patch.location?.trim() ?? null) : existing.location,
    category: patch.category ?? existing.category,
    colorHex: patch.colorHex ?? existing.colorHex,
    startDate: patch.startDate ?? existing.startDate,
    endDate: patch.endDate ?? (patch.startDate && existing.endDate < patch.startDate ? patch.startDate : existing.endDate),
    isAllDay: nextIsAllDay,
    startTime: nextIsAllDay ? null : (patch.startTime !== undefined ? patch.startTime : existing.startTime),
    endTime: nextIsAllDay ? null : (patch.endTime !== undefined ? patch.endTime : existing.endTime),
    reminderMinutes:
      patch.reminderMinutes !== undefined ? patch.reminderMinutes : existing.reminderMinutes,
    repeatFrequency: patch.repeatFrequency ?? existing.repeatFrequency,
    linkedHolidayId:
      patch.linkedHolidayId !== undefined ? patch.linkedHolidayId : existing.linkedHolidayId,
    updatedAt: now,
  };

  await db.runAsync(
    `UPDATE personal_events
     SET title = ?, notes = ?, location = ?, category = ?, color_hex = ?,
         start_date = ?, end_date = ?, start_time = ?, end_time = ?, is_all_day = ?,
         reminder_minutes = ?, repeat_frequency = ?, linked_holiday_id = ?,
         sync_status = 'pending', updated_at = ?
     WHERE id = ?`,
    [
      next.title,
      next.notes,
      next.location,
      next.category,
      next.colorHex,
      next.startDate,
      next.endDate,
      next.startTime,
      next.endTime,
      next.isAllDay ? 1 : 0,
      next.reminderMinutes,
      next.repeatFrequency,
      next.linkedHolidayId,
      now,
      eventId,
    ],
  );

  return next;
}

export async function deletePersonalEvent(
  db: DatabaseAdapter,
  eventId: string,
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE personal_events SET deleted_at = ?, sync_status = 'pending', updated_at = ? WHERE id = ?`,
    [now, now, eventId],
  );
}

export async function duplicatePersonalEvent(
  db: DatabaseAdapter,
  eventId: string,
  overrideStartDate?: string,
): Promise<PersonalEventRecord> {
  const existing = await getPersonalEventById(db, eventId);
  if (!existing) {
    throw new Error(`Personal event "${eventId}" not found.`);
  }
  return createPersonalEvent(db, {
    userId: existing.userId,
    title: `${existing.title} (Copy)`,
    notes: existing.notes,
    location: existing.location,
    category: existing.category,
    colorHex: existing.colorHex,
    startDate: overrideStartDate ?? existing.startDate,
    endDate: overrideStartDate ?? existing.endDate,
    startTime: existing.startTime,
    endTime: existing.endTime,
    isAllDay: existing.isAllDay,
    reminderMinutes: existing.reminderMinutes,
    repeatFrequency: existing.repeatFrequency,
    linkedHolidayId: existing.linkedHolidayId,
  });
}
