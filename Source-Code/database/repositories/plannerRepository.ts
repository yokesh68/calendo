import type {
  PlanItemRecord,
  PlanItemType,
  PlanReminderRecord,
  PlanStatus,
  PlanTemplateId,
  SmartHolidayPlanBundle,
  SmartHolidayPlanRecord,
  TaskPriority,
} from '../../types/calendar';
import type { DatabaseAdapter } from '../sqliteClient';
import { computePlanCompletionStats } from '../../services/planner/smartPlannerService';

interface PlanRow {
  id: string;
  user_id: string;
  anchor_holiday_id: string | null;
  template_id: string | null;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  priority: string;
  color_hex: string;
  status: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface PlanItemRow {
  id: string;
  plan_id: string;
  user_id: string;
  item_type: string;
  title: string;
  notes: string | null;
  target_date: string | null;
  priority: string;
  is_completed: number;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface PlanReminderRow {
  id: string;
  plan_id: string;
  user_id: string;
  label: string;
  remind_date: string;
  remind_time: string;
  lead_days: number;
  is_enabled: number;
  created_at: string;
  deleted_at: string | null;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mapPlanRow(row: PlanRow): SmartHolidayPlanRecord {
  return {
    id: row.id,
    userId: row.user_id,
    anchorHolidayId: row.anchor_holiday_id,
    templateId: (row.template_id as PlanTemplateId | null) ?? null,
    title: row.title,
    description: row.description,
    startDate: row.start_date,
    endDate: row.end_date,
    priority: (row.priority as TaskPriority) || 'medium',
    colorHex: row.color_hex || '#2563EB',
    status: (row.status as PlanStatus) || 'active',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapItemRow(row: PlanItemRow): PlanItemRecord {
  return {
    id: row.id,
    planId: row.plan_id,
    userId: row.user_id,
    itemType: (row.item_type === 'milestone' ? 'milestone' : 'task') as PlanItemType,
    title: row.title,
    notes: row.notes,
    targetDate: row.target_date,
    priority: (row.priority as TaskPriority) || 'medium',
    isCompleted: row.is_completed === 1,
    completedAt: row.completed_at,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapReminderRow(row: PlanReminderRow): PlanReminderRecord {
  return {
    id: row.id,
    planId: row.plan_id,
    userId: row.user_id,
    label: row.label,
    remindDate: row.remind_date,
    remindTime: row.remind_time || '09:00',
    leadDays: Number(row.lead_days ?? 1),
    isEnabled: row.is_enabled === 1,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  };
}

function assembleBundle(
  plan: SmartHolidayPlanRecord,
  allItems: PlanItemRecord[],
  allReminders: PlanReminderRecord[],
): SmartHolidayPlanBundle {
  const items = allItems
    .filter((i) => i.planId === plan.id && !i.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder || (a.targetDate ?? '').localeCompare(b.targetDate ?? ''));
  const tasks = items.filter((i) => i.itemType === 'task');
  const milestones = items.filter((i) => i.itemType === 'milestone');
  const reminders = allReminders
    .filter((r) => r.planId === plan.id && !r.deletedAt)
    .sort((a, b) => a.remindDate.localeCompare(b.remindDate));
  return {
    plan,
    items,
    tasks,
    milestones,
    reminders,
    completion: computePlanCompletionStats(items),
  };
}

export async function listAllPlanBundles(
  db: DatabaseAdapter,
  userId: string,
): Promise<SmartHolidayPlanBundle[]> {
  const [planRows, itemRows, reminderRows] = await Promise.all([
    db.getAllAsync<PlanRow>(
      `SELECT * FROM holiday_plans
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY start_date ASC, created_at DESC`,
      [userId],
    ),
    db.getAllAsync<PlanItemRow>(
      `SELECT * FROM plan_items
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY sort_order ASC, target_date ASC`,
      [userId],
    ),
    db.getAllAsync<PlanReminderRow>(
      `SELECT * FROM plan_reminders
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY remind_date ASC`,
      [userId],
    ),
  ]);

  const plans = planRows.map(mapPlanRow);
  const items = itemRows.map(mapItemRow);
  const reminders = reminderRows.map(mapReminderRow);
  return plans.map((plan) => assembleBundle(plan, items, reminders));
}

export async function listPlanBundlesForYear(
  db: DatabaseAdapter,
  userId: string,
  year: number,
): Promise<SmartHolidayPlanBundle[]> {
  const all = await listAllPlanBundles(db, userId);
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  return all.filter((b) => b.plan.startDate <= yearEnd && b.plan.endDate >= yearStart);
}

export async function getHolidayPlanBundle(
  db: DatabaseAdapter,
  planId: string,
): Promise<SmartHolidayPlanBundle | null> {
  const [planRow, itemRows, reminderRows] = await Promise.all([
    db.getFirstAsync<PlanRow>(
      `SELECT * FROM holiday_plans WHERE id = ? AND deleted_at IS NULL`,
      [planId],
    ),
    db.getAllAsync<PlanItemRow>(
      `SELECT * FROM plan_items WHERE plan_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC`,
      [planId],
    ),
    db.getAllAsync<PlanReminderRow>(
      `SELECT * FROM plan_reminders WHERE plan_id = ? AND deleted_at IS NULL ORDER BY remind_date ASC`,
      [planId],
    ),
  ]);
  if (!planRow) return null;
  return assembleBundle(
    mapPlanRow(planRow),
    itemRows.map(mapItemRow),
    reminderRows.map(mapReminderRow),
  );
}

export interface CreateHolidayPlanInput {
  userId: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  priority?: TaskPriority;
  colorHex?: string;
  templateId?: PlanTemplateId | null;
  anchorHolidayId?: string | null;
  initialItems?: Array<{
    itemType: PlanItemType;
    title: string;
    targetDate?: string | null;
    priority?: TaskPriority;
    notes?: string | null;
  }>;
  initialReminders?: Array<{
    label: string;
    remindDate: string;
    remindTime?: string;
    leadDays?: number;
  }>;
}

export async function createHolidayPlan(
  db: DatabaseAdapter,
  input: CreateHolidayPlanInput,
): Promise<SmartHolidayPlanBundle> {
  const now = new Date().toISOString();
  const planId = generateId('hp');
  const title = input.title.trim();
  const description = input.description?.trim() || null;
  const priority: TaskPriority = input.priority ?? 'medium';
  const colorHex = input.colorHex || '#2563EB';
  const status: PlanStatus = 'active';

  await db.runAsync(
    `INSERT INTO holiday_plans (
      id, user_id, anchor_holiday_id, template_id, title, description,
      start_date, end_date, priority, color_hex, status, created_at, updated_at, deleted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      planId,
      input.userId,
      input.anchorHolidayId ?? null,
      input.templateId ?? null,
      title,
      description,
      input.startDate,
      input.endDate,
      priority,
      colorHex,
      status,
      now,
      now,
    ],
  );

  const items: PlanItemRecord[] = [];
  if (input.initialItems?.length) {
    for (let idx = 0; idx < input.initialItems.length; idx++) {
      const item = input.initialItems[idx]!;
      const created = await addPlanItem(db, {
        planId,
        userId: input.userId,
        itemType: item.itemType,
        title: item.title,
        targetDate: item.targetDate ?? input.startDate,
        priority: item.priority ?? priority,
        notes: item.notes ?? null,
        sortOrder: idx,
      });
      items.push(created);
    }
  }

  const reminders: PlanReminderRecord[] = [];
  if (input.initialReminders?.length) {
    for (const rem of input.initialReminders) {
      const createdRem = await addPlanReminder(db, {
        planId,
        userId: input.userId,
        label: rem.label,
        remindDate: rem.remindDate,
        remindTime: rem.remindTime ?? '09:00',
        leadDays: rem.leadDays ?? 1,
      });
      reminders.push(createdRem);
    }
  }

  const plan: SmartHolidayPlanRecord = {
    id: planId,
    userId: input.userId,
    anchorHolidayId: input.anchorHolidayId ?? null,
    templateId: input.templateId ?? null,
    title,
    description,
    startDate: input.startDate,
    endDate: input.endDate,
    priority,
    colorHex,
    status,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  return assembleBundle(plan, items, reminders);
}

export async function updateHolidayPlan(
  db: DatabaseAdapter,
  planId: string,
  patch: Partial<{
    title: string;
    description: string | null;
    startDate: string;
    endDate: string;
    priority: TaskPriority;
    colorHex: string;
    status: PlanStatus;
  }>,
): Promise<SmartHolidayPlanRecord | null> {
  const existing = await db.getFirstAsync<PlanRow>(
    `SELECT * FROM holiday_plans WHERE id = ? AND deleted_at IS NULL`,
    [planId],
  );
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
  const nextDesc =
    patch.description !== undefined ? (patch.description?.trim() || null) : existing.description;
  const nextStart = patch.startDate ?? existing.start_date;
  const nextEnd = patch.endDate ?? existing.end_date;
  const nextPriority = patch.priority ?? (existing.priority as TaskPriority);
  const nextColor = patch.colorHex ?? existing.color_hex;
  const nextStatus = patch.status ?? (existing.status as PlanStatus);

  await db.runAsync(
    `UPDATE holiday_plans
     SET title = ?, description = ?, start_date = ?, end_date = ?,
         priority = ?, color_hex = ?, status = ?, updated_at = ?
     WHERE id = ?`,
    [nextTitle, nextDesc, nextStart, nextEnd, nextPriority, nextColor, nextStatus, now, planId],
  );

  return {
    ...mapPlanRow(existing),
    title: nextTitle,
    description: nextDesc,
    startDate: nextStart,
    endDate: nextEnd,
    priority: nextPriority,
    colorHex: nextColor,
    status: nextStatus,
    updatedAt: now,
  };
}

export async function deleteHolidayPlan(db: DatabaseAdapter, planId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(`UPDATE holiday_plans SET deleted_at = ?, updated_at = ? WHERE id = ?`, [
    now,
    now,
    planId,
  ]);
  await db.runAsync(`UPDATE plan_items SET deleted_at = ?, updated_at = ? WHERE plan_id = ?`, [
    now,
    now,
    planId,
  ]);
  await db.runAsync(`UPDATE plan_reminders SET deleted_at = ? WHERE plan_id = ?`, [now, planId]);
}

export async function addPlanItem(
  db: DatabaseAdapter,
  input: {
    planId: string;
    userId: string;
    itemType: PlanItemType;
    title: string;
    notes?: string | null;
    targetDate?: string | null;
    priority?: TaskPriority;
    sortOrder?: number;
  },
): Promise<PlanItemRecord> {
  const now = new Date().toISOString();
  const id = generateId(input.itemType === 'milestone' ? 'ms' : 'pt');
  const title = input.title.trim();
  const notes = input.notes?.trim() || null;
  const priority: TaskPriority = input.priority ?? 'medium';
  const sortOrder = input.sortOrder ?? 0;

  await db.runAsync(
    `INSERT INTO plan_items (
      id, plan_id, user_id, item_type, title, notes, target_date, priority,
      is_completed, completed_at, sort_order, created_at, updated_at, deleted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?, NULL)`,
    [
      id,
      input.planId,
      input.userId,
      input.itemType,
      title,
      notes,
      input.targetDate ?? null,
      priority,
      sortOrder,
      now,
      now,
    ],
  );

  // If a plan was completed before adding a new unchecked item, mark it active
  await db.runAsync(
    `UPDATE holiday_plans SET status = 'active', updated_at = ? WHERE id = ? AND status = 'completed'`,
    [now, input.planId],
  );

  return {
    id,
    planId: input.planId,
    userId: input.userId,
    itemType: input.itemType,
    title,
    notes,
    targetDate: input.targetDate ?? null,
    priority,
    isCompleted: false,
    completedAt: null,
    sortOrder,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

export async function togglePlanItemCompleted(
  db: DatabaseAdapter,
  itemId: string,
): Promise<boolean | null> {
  const existing = await db.getFirstAsync<PlanItemRow>(
    `SELECT * FROM plan_items WHERE id = ? AND deleted_at IS NULL`,
    [itemId],
  );
  if (!existing) return null;

  const nextCompleted = existing.is_completed !== 1;
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE plan_items SET is_completed = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
    [nextCompleted ? 1 : 0, nextCompleted ? now : null, now, itemId],
  );

  // Recalculate plan completion status
  const planItems = await db.getAllAsync<PlanItemRow>(
    `SELECT * FROM plan_items WHERE plan_id = ? AND deleted_at IS NULL`,
    [existing.plan_id],
  );
  const allDone =
    planItems.length > 0 &&
    planItems.every((r) => (r.id === itemId ? nextCompleted : r.is_completed === 1));
  await db.runAsync(`UPDATE holiday_plans SET status = ?, updated_at = ? WHERE id = ?`, [
    allDone ? 'completed' : 'active',
    now,
    existing.plan_id,
  ]);

  return nextCompleted;
}

export async function deletePlanItem(db: DatabaseAdapter, itemId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(`UPDATE plan_items SET deleted_at = ?, updated_at = ? WHERE id = ?`, [
    now,
    now,
    itemId,
  ]);
}

export async function addPlanReminder(
  db: DatabaseAdapter,
  input: {
    planId: string;
    userId: string;
    label: string;
    remindDate: string;
    remindTime?: string;
    leadDays?: number;
  },
): Promise<PlanReminderRecord> {
  const now = new Date().toISOString();
  const id = generateId('pr');
  const label = input.label.trim();
  const remindTime = input.remindTime ?? '09:00';
  const leadDays = input.leadDays ?? 1;

  await db.runAsync(
    `INSERT INTO plan_reminders (
      id, plan_id, user_id, label, remind_date, remind_time, lead_days, is_enabled, created_at, deleted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, NULL)`,
    [id, input.planId, input.userId, label, input.remindDate, remindTime, leadDays, now],
  );

  return {
    id,
    planId: input.planId,
    userId: input.userId,
    label,
    remindDate: input.remindDate,
    remindTime,
    leadDays,
    isEnabled: true,
    createdAt: now,
    deletedAt: null,
  };
}

export async function togglePlanReminder(
  db: DatabaseAdapter,
  reminderId: string,
): Promise<boolean | null> {
  const existing = await db.getFirstAsync<PlanReminderRow>(
    `SELECT * FROM plan_reminders WHERE id = ? AND deleted_at IS NULL`,
    [reminderId],
  );
  if (!existing) return null;
  const nextEnabled = existing.is_enabled !== 1;
  await db.runAsync(`UPDATE plan_reminders SET is_enabled = ? WHERE id = ?`, [
    nextEnabled ? 1 : 0,
    reminderId,
  ]);
  return nextEnabled;
}

export async function deletePlanReminder(db: DatabaseAdapter, reminderId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(`UPDATE plan_reminders SET deleted_at = ? WHERE id = ?`, [now, reminderId]);
}
