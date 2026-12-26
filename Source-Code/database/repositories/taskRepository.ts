import type { TaskPriority, TaskRecord } from '../../types/calendar';
import type { DatabaseAdapter } from '../sqliteClient';

interface TaskRow {
  id: string;
  user_id: string;
  linked_holiday_id: string | null;
  linked_event_id: string | null;
  title: string;
  notes: string | null;
  priority: string;
  due_date: string | null;
  due_time: string | null;
  is_completed: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapTaskRow(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    userId: row.user_id,
    linkedHolidayId: row.linked_holiday_id,
    linkedEventId: row.linked_event_id,
    title: row.title,
    notes: row.notes,
    priority: (row.priority as TaskPriority) ?? 'medium',
    dueDate: row.due_date,
    dueTime: row.due_time,
    isCompleted: row.is_completed === 1,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function listTasksForUser(
  db: DatabaseAdapter,
  userId: string,
): Promise<TaskRecord[]> {
  const rows = await db.getAllAsync<TaskRow>(
    `SELECT * FROM tasks
     WHERE user_id = ? AND deleted_at IS NULL
     ORDER BY is_completed ASC, COALESCE(due_date, '9999-12-31') ASC, created_at DESC`,
    [userId],
  );
  return rows.map(mapTaskRow);
}

export async function countTasksInMonth(
  db: DatabaseAdapter,
  userId: string,
  year: number,
  monthOneBased: number,
): Promise<number> {
  const prefix = `${year}-${String(monthOneBased).padStart(2, '0')}`;
  const row = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM tasks
     WHERE user_id = ? AND due_date LIKE ? AND deleted_at IS NULL`,
    [userId, `${prefix}%`],
  );
  return row?.cnt ?? 0;
}

export interface CreateTaskInput {
  userId: string;
  title: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  notes?: string | null;
  linkedHolidayId?: string | null;
}

export async function createTask(
  db: DatabaseAdapter,
  input: CreateTaskInput,
): Promise<TaskRecord> {
  const now = new Date().toISOString();
  const id = generateId('tsk');
  const priority: TaskPriority = input.priority ?? 'medium';

  await db.runAsync(
    `INSERT INTO tasks (
      id, user_id, linked_holiday_id, linked_event_id, title, notes, priority,
      due_date, due_time, is_completed, completed_at, sync_status, deleted_at, created_at, updated_at
    ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, NULL, 0, NULL, 'pending', NULL, ?, ?)`,
    [
      id,
      input.userId,
      input.linkedHolidayId ?? null,
      input.title.trim(),
      input.notes?.trim() ?? null,
      priority,
      input.dueDate ?? null,
      now,
      now,
    ],
  );

  return {
    id,
    userId: input.userId,
    linkedHolidayId: input.linkedHolidayId ?? null,
    linkedEventId: null,
    title: input.title.trim(),
    notes: input.notes?.trim() ?? null,
    priority,
    dueDate: input.dueDate ?? null,
    dueTime: null,
    isCompleted: false,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export async function toggleTaskCompleted(
  db: DatabaseAdapter,
  taskId: string,
  nextCompleted: boolean,
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE tasks
     SET is_completed = ?, completed_at = ?, sync_status = 'pending', updated_at = ?
     WHERE id = ?`,
    [nextCompleted ? 1 : 0, nextCompleted ? now : null, now, taskId],
  );
}
