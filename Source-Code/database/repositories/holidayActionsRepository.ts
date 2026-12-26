import type { DatabaseAdapter } from '../sqliteClient';

export interface HolidayPlanRecord {
  id: string;
  userId: string;
  anchorHolidayId: string | null;
  title: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HolidayReminderRecord {
  id: string;
  userId: string;
  holidayId: string;
  leadDays: number;
  remindDate: string;
  remindTime: string;
  label: string;
  isEnabled: boolean;
  createdAt: string;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function isHolidayFavorited(
  db: DatabaseAdapter,
  userId: string,
  holidayId: string,
): Promise<boolean> {
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM holiday_bookmarks
     WHERE user_id = ? AND holiday_id = ? AND deleted_at IS NULL`,
    [userId, holidayId],
  );
  return Boolean(row);
}

export async function toggleHolidayFavorite(
  db: DatabaseAdapter,
  userId: string,
  holidayId: string,
): Promise<boolean> {
  const currentlyFav = await isHolidayFavorited(db, userId, holidayId);
  const now = new Date().toISOString();

  if (currentlyFav) {
    await db.runAsync(
      `UPDATE holiday_bookmarks SET deleted_at = ?
       WHERE user_id = ? AND holiday_id = ?`,
      [now, userId, holidayId],
    );
    return false;
  }

  await db.runAsync(
    `INSERT OR REPLACE INTO holiday_bookmarks (id, user_id, holiday_id, created_at, deleted_at)
     VALUES (?, ?, ?, ?, NULL)`,
    [`fav-${userId}-${holidayId}`, userId, holidayId, now],
  );
  return true;
}

export async function listPlansForHoliday(
  db: DatabaseAdapter,
  userId: string,
  holidayId: string,
): Promise<HolidayPlanRecord[]> {
  const rows = await db.getAllAsync<{
    id: string;
    user_id: string;
    anchor_holiday_id: string | null;
    title: string;
    leave_type: string;
    start_date: string;
    end_date: string;
    notes: string | null;
    created_at: string;
    updated_at: string;
  }>(
    `SELECT * FROM leave_plans
     WHERE user_id = ? AND anchor_holiday_id = ? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [userId, holidayId],
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    anchorHolidayId: r.anchor_holiday_id,
    title: r.title,
    leaveType: r.leave_type,
    startDate: r.start_date,
    endDate: r.end_date,
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function createHolidayPersonalPlan(
  db: DatabaseAdapter,
  input: {
    userId: string;
    anchorHolidayId: string;
    title: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    notes?: string | null;
  },
): Promise<HolidayPlanRecord> {
  const id = generateId('pln');
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO leave_plans (
      id, user_id, anchor_holiday_id, title, leave_type, start_date, end_date, notes, created_at, updated_at, deleted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      id,
      input.userId,
      input.anchorHolidayId,
      input.title.trim(),
      input.leaveType,
      input.startDate,
      input.endDate,
      input.notes?.trim() ?? null,
      now,
      now,
    ],
  );

  return {
    id,
    userId: input.userId,
    anchorHolidayId: input.anchorHolidayId,
    title: input.title.trim(),
    leaveType: input.leaveType,
    startDate: input.startDate,
    endDate: input.endDate,
    notes: input.notes?.trim() ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function listRemindersForHoliday(
  db: DatabaseAdapter,
  userId: string,
  holidayId: string,
): Promise<HolidayReminderRecord[]> {
  const rows = await db.getAllAsync<{
    id: string;
    user_id: string;
    holiday_id: string;
    lead_days: number;
    remind_date: string;
    remind_time: string;
    label: string;
    is_enabled: number;
    created_at: string;
  }>(
    `SELECT * FROM holiday_reminders
     WHERE user_id = ? AND holiday_id = ?
     ORDER BY lead_days ASC`,
    [userId, holidayId],
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    holidayId: r.holiday_id,
    leadDays: r.lead_days,
    remindDate: r.remind_date,
    remindTime: r.remind_time,
    label: r.label,
    isEnabled: r.is_enabled === 1,
    createdAt: r.created_at,
  }));
}

export async function createHolidayReminder(
  db: DatabaseAdapter,
  input: {
    userId: string;
    holidayId: string;
    leadDays: number;
    remindDate: string;
    remindTime: string;
    label: string;
  },
): Promise<HolidayReminderRecord> {
  const id = generateId('rem');
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO holiday_reminders (
      id, user_id, holiday_id, lead_days, remind_date, remind_time, label, is_enabled, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      input.userId,
      input.holidayId,
      input.leadDays,
      input.remindDate,
      input.remindTime,
      input.label,
      now,
    ],
  );

  return {
    id,
    userId: input.userId,
    holidayId: input.holidayId,
    leadDays: input.leadDays,
    remindDate: input.remindDate,
    remindTime: input.remindTime,
    label: input.label,
    isEnabled: true,
    createdAt: now,
  };
}
