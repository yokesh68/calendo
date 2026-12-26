import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { runMigrationsAndSeed } from '../../database/sqliteClient';
import {
  addPlanItem,
  addPlanReminder,
  createHolidayPlan,
  deleteHolidayPlan,
  getHolidayPlanBundle,
  listAllPlanBundles,
  listPlanBundlesForYear,
  togglePlanItemCompleted,
  togglePlanReminder,
  updateHolidayPlan,
} from '../../database/repositories/plannerRepository';
import {
  buildPlanCalendarDayMap,
  buildPlanTimelineNodes,
  buildTemplateFormDraft,
  computePlanCompletionStats,
  HOLIDAY_PLAN_TEMPLATES,
  searchHolidayPlanBundles,
  validateHolidayPlanInput,
  validatePlanReminderInput,
} from '../../services/planner/smartPlannerService';
import type {
  PlanItemRecord,
  PlanReminderRecord,
  SmartHolidayPlanRecord,
} from '../../types/calendar';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

function makePlannerMemoryDb(): DatabaseAdapter {
  const migrations = new Set<number>();
  const plans: SmartHolidayPlanRecord[] = [];
  const items: PlanItemRecord[] = [];
  const reminders: PlanReminderRecord[] = [];

  return {
    execAsync: async () => undefined,
    runAsync: async (sql: string, params: SqlBindValue[] = []) => {
      if (sql.includes('INSERT INTO schema_migrations')) {
        migrations.add(Number(params[0]));
      } else if (sql.includes('INSERT INTO holiday_plans')) {
        plans.push({
          id: String(params[0]),
          userId: String(params[1]),
          anchorHolidayId: params[2] ? String(params[2]) : null,
          templateId: params[3] ? (String(params[3]) as SmartHolidayPlanRecord['templateId']) : null,
          title: String(params[4]),
          description: params[5] ? String(params[5]) : null,
          startDate: String(params[6]),
          endDate: String(params[7]),
          priority: String(params[8]) as SmartHolidayPlanRecord['priority'],
          colorHex: String(params[9]),
          status: String(params[10]) as SmartHolidayPlanRecord['status'],
          createdAt: String(params[11]),
          updatedAt: String(params[12]),
          deletedAt: null,
        });
      } else if (sql.includes('UPDATE holiday_plans') && sql.includes('SET title = ?')) {
        const id = String(params[8]);
        const target = plans.find((p) => p.id === id);
        if (target) {
          target.title = String(params[0]);
          target.description = params[1] ? String(params[1]) : null;
          target.startDate = String(params[2]);
          target.endDate = String(params[3]);
          target.priority = String(params[4]) as SmartHolidayPlanRecord['priority'];
          target.colorHex = String(params[5]);
          target.status = String(params[6]) as SmartHolidayPlanRecord['status'];
          target.updatedAt = String(params[7]);
        }
      } else if (sql.includes('UPDATE holiday_plans SET status = ?')) {
        const target = plans.find((p) => p.id === String(params[2]));
        if (target) {
          target.status = String(params[0]) as SmartHolidayPlanRecord['status'];
          target.updatedAt = String(params[1]);
        }
      } else if (sql.includes('UPDATE holiday_plans SET deleted_at = ?')) {
        const target = plans.find((p) => p.id === String(params[2]));
        if (target) target.deletedAt = String(params[0]);
      } else if (sql.includes('INSERT INTO plan_items')) {
        items.push({
          id: String(params[0]),
          planId: String(params[1]),
          userId: String(params[2]),
          itemType: String(params[3]) as PlanItemRecord['itemType'],
          title: String(params[4]),
          notes: params[5] ? String(params[5]) : null,
          targetDate: params[6] ? String(params[6]) : null,
          priority: String(params[7]) as PlanItemRecord['priority'],
          isCompleted: false,
          completedAt: null,
          sortOrder: Number(params[8] ?? 0),
          createdAt: String(params[9]),
          updatedAt: String(params[10]),
          deletedAt: null,
        });
      } else if (sql.includes('UPDATE plan_items SET is_completed = ?')) {
        const target = items.find((i) => i.id === String(params[3]));
        if (target) {
          target.isCompleted = Number(params[0]) === 1;
          target.completedAt = params[1] ? String(params[1]) : null;
          target.updatedAt = String(params[2]);
        }
      } else if (sql.includes('UPDATE plan_items SET deleted_at = ? WHERE plan_id = ?')) {
        const pid = String(params[2]);
        items.filter((i) => i.planId === pid).forEach((i) => (i.deletedAt = String(params[0])));
      } else if (sql.includes('UPDATE plan_items SET deleted_at = ?')) {
        const target = items.find((i) => i.id === String(params[2]));
        if (target) target.deletedAt = String(params[0]);
      } else if (sql.includes('INSERT INTO plan_reminders')) {
        reminders.push({
          id: String(params[0]),
          planId: String(params[1]),
          userId: String(params[2]),
          label: String(params[3]),
          remindDate: String(params[4]),
          remindTime: String(params[5]),
          leadDays: Number(params[6]),
          isEnabled: true,
          createdAt: String(params[7]),
          deletedAt: null,
        });
      } else if (sql.includes('UPDATE plan_reminders SET is_enabled = ?')) {
        const target = reminders.find((r) => r.id === String(params[1]));
        if (target) target.isEnabled = Number(params[0]) === 1;
      } else if (sql.includes('UPDATE plan_reminders SET deleted_at = ? WHERE plan_id = ?')) {
        const pid = String(params[1]);
        reminders.filter((r) => r.planId === pid).forEach((r) => (r.deletedAt = String(params[0])));
      } else if (sql.includes('UPDATE plan_reminders SET deleted_at = ?')) {
        const target = reminders.find((r) => r.id === String(params[1]));
        if (target) target.deletedAt = String(params[0]);
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = Number(sql.match(/version = (\d+)/)?.[1] ?? 1);
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
      }
      if (sql.includes('FROM holiday_plans WHERE id = ?')) {
        const p = plans.find((x) => x.id === String(params[0]) && !x.deletedAt);
        if (!p) return null;
        return {
          id: p.id,
          user_id: p.userId,
          anchor_holiday_id: p.anchorHolidayId,
          template_id: p.templateId,
          title: p.title,
          description: p.description,
          start_date: p.startDate,
          end_date: p.endDate,
          priority: p.priority,
          color_hex: p.colorHex,
          status: p.status,
          created_at: p.createdAt,
          updated_at: p.updatedAt,
          deleted_at: p.deletedAt,
        } as unknown as T;
      }
      if (sql.includes('FROM plan_items WHERE id = ?')) {
        const it = items.find((x) => x.id === String(params[0]) && !x.deletedAt);
        if (!it) return null;
        return {
          id: it.id,
          plan_id: it.planId,
          user_id: it.userId,
          item_type: it.itemType,
          title: it.title,
          notes: it.notes,
          target_date: it.targetDate,
          priority: it.priority,
          is_completed: it.isCompleted ? 1 : 0,
          completed_at: it.completedAt,
          sort_order: it.sortOrder,
          created_at: it.createdAt,
          updated_at: it.updatedAt,
          deleted_at: it.deletedAt,
        } as unknown as T;
      }
      if (sql.includes('FROM plan_reminders WHERE id = ?')) {
        const rem = reminders.find((x) => x.id === String(params[0]) && !x.deletedAt);
        if (!rem) return null;
        return {
          id: rem.id,
          plan_id: rem.planId,
          user_id: rem.userId,
          label: rem.label,
          remind_date: rem.remindDate,
          remind_time: rem.remindTime,
          lead_days: rem.leadDays,
          is_enabled: rem.isEnabled ? 1 : 0,
          created_at: rem.createdAt,
          deleted_at: rem.deletedAt,
        } as unknown as T;
      }
      return null;
    },
    getAllAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T[]> => {
      if (sql.includes('FROM holiday_plans')) {
        return plans
          .filter((p) => p.userId === String(params[0]) && !p.deletedAt)
          .map((p) => ({
            id: p.id,
            user_id: p.userId,
            anchor_holiday_id: p.anchorHolidayId,
            template_id: p.templateId,
            title: p.title,
            description: p.description,
            start_date: p.startDate,
            end_date: p.endDate,
            priority: p.priority,
            color_hex: p.colorHex,
            status: p.status,
            created_at: p.createdAt,
            updated_at: p.updatedAt,
            deleted_at: p.deletedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM plan_items WHERE plan_id = ?')) {
        const pid = String(params[0]);
        return items
          .filter((i) => i.planId === pid && !i.deletedAt)
          .map((i) => ({
            id: i.id,
            plan_id: i.planId,
            user_id: i.userId,
            item_type: i.itemType,
            title: i.title,
            notes: i.notes,
            target_date: i.targetDate,
            priority: i.priority,
            is_completed: i.isCompleted ? 1 : 0,
            completed_at: i.completedAt,
            sort_order: i.sortOrder,
            created_at: i.createdAt,
            updated_at: i.updatedAt,
            deleted_at: i.deletedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM plan_items')) {
        const uid = String(params[0]);
        return items
          .filter((i) => i.userId === uid && !i.deletedAt)
          .map((i) => ({
            id: i.id,
            plan_id: i.planId,
            user_id: i.userId,
            item_type: i.itemType,
            title: i.title,
            notes: i.notes,
            target_date: i.targetDate,
            priority: i.priority,
            is_completed: i.isCompleted ? 1 : 0,
            completed_at: i.completedAt,
            sort_order: i.sortOrder,
            created_at: i.createdAt,
            updated_at: i.updatedAt,
            deleted_at: i.deletedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM plan_reminders WHERE plan_id = ?')) {
        const pid = String(params[0]);
        return reminders
          .filter((r) => r.planId === pid && !r.deletedAt)
          .map((r) => ({
            id: r.id,
            plan_id: r.planId,
            user_id: r.userId,
            label: r.label,
            remind_date: r.remindDate,
            remind_time: r.remindTime,
            lead_days: r.leadDays,
            is_enabled: r.isEnabled ? 1 : 0,
            created_at: r.createdAt,
            deleted_at: r.deletedAt,
          })) as unknown as T[];
      }
      if (sql.includes('FROM plan_reminders')) {
        const uid = String(params[0]);
        return reminders
          .filter((r) => r.userId === uid && !r.deletedAt)
          .map((r) => ({
            id: r.id,
            plan_id: r.planId,
            user_id: r.userId,
            label: r.label,
            remind_date: r.remindDate,
            remind_time: r.remindTime,
            lead_days: r.leadDays,
            is_enabled: r.isEnabled ? 1 : 0,
            created_at: r.createdAt,
            deleted_at: r.deletedAt,
          })) as unknown as T[];
      }
      return [];
    },
  };
}

describe('SmartHolidayPlanner Service & Repository (Phase 13)', () => {
  test('provides all 5 required plan templates and builds valid drafts', () => {
    const names = HOLIDAY_PLAN_TEMPLATES.map((t) => t.name);
    expect(names).toEqual([
      'Pongal Holiday Plan',
      'Summer Vacation Plan',
      'Family Holiday Plan',
      'Festival Preparation Plan',
      'Personal Holiday Plan',
    ]);

    const pongalDraft = buildTemplateFormDraft('pongal', '2026-01-14');
    expect(pongalDraft.startDate).toBe('2026-01-14');
    expect(pongalDraft.endDate).toBe('2026-01-17');
    expect(pongalDraft.starterReminder.remindDate).toBe('2026-01-11');
    expect(pongalDraft.starterItems.some((i) => i.itemType === 'milestone')).toBe(true);
    expect(pongalDraft.starterItems.some((i) => i.itemType === 'task')).toBe(true);
  });

  test('validates plan inputs and reminder inputs accurately', () => {
    expect(
      validateHolidayPlanInput({ title: '', startDate: '2026-01-14', endDate: '2026-01-17' }),
    ).toBe('Plan name is required.');
    expect(
      validateHolidayPlanInput({
        title: 'Trip',
        startDate: '2026-01-17',
        endDate: '2026-01-14',
      }),
    ).toBe('End date cannot be earlier than start date.');
    expect(
      validateHolidayPlanInput({
        title: 'Trip',
        startDate: '2026-01-14',
        endDate: '2026-01-17',
      }),
    ).toBeNull();

    expect(
      validatePlanReminderInput({ label: '', remindDate: '2026-01-10', remindTime: '09:00' }),
    ).toBe('Reminder label is required.');
    expect(
      validatePlanReminderInput({ label: 'Check', remindDate: '2026-01-10', remindTime: '9am' }),
    ).toBe('Reminder time must be in 24-hour HH:mm format.');
  });

  test('persists plans, tasks, milestones, reminders, tracks completion, and builds timeline + calendar maps', async () => {
    const db = makePlannerMemoryDb();
    await runMigrationsAndSeed(db);

    const draft = buildTemplateFormDraft('pongal', '2026-01-14');
    const created = await createHolidayPlan(db, {
      userId: 'guest-local',
      title: draft.title,
      description: draft.description,
      startDate: draft.startDate,
      endDate: draft.endDate,
      priority: 'high',
      colorHex: draft.colorHex,
      templateId: draft.templateId,
      initialItems: [
        { itemType: 'milestone', title: 'Thai Pongal Pooja', targetDate: '2026-01-15', priority: 'high' },
        { itemType: 'task', title: 'Buy sugarcane', targetDate: '2026-01-14', priority: 'medium' },
      ],
      initialReminders: [draft.starterReminder],
    });

    expect(created.completion.totalItems).toBe(2);
    expect(created.completion.percent).toBe(0);

    // Add extra task and milestone
    const addedTask = await addPlanItem(db, {
      planId: created.plan.id,
      userId: 'guest-local',
      itemType: 'task',
      title: 'Book bus seats',
      targetDate: '2026-01-14',
      priority: 'high',
    });
    expect(addedTask.itemType).toBe('task');

    const addedRem = await addPlanReminder(db, {
      planId: created.plan.id,
      userId: 'guest-local',
      label: 'Pack bags',
      remindDate: '2026-01-13',
      remindTime: '20:00',
    });
    expect(addedRem.isEnabled).toBe(true);
    await togglePlanReminder(db, addedRem.id);

    // Toggle all 3 items completed -> plan status moves to completed
    for (const item of [...created.items, addedTask]) {
      await togglePlanItemCompleted(db, item.id);
    }

    const updatedBundle = await getHolidayPlanBundle(db, created.plan.id);
    expect(updatedBundle?.completion.percent).toBe(100);
    expect(updatedBundle?.plan.status).toBe('completed');

    // Timeline chronological sorting & calendar map spans
    const timeline = buildPlanTimelineNodes([updatedBundle!]);
    expect(timeline[0]?.kind).toBe('reminder');
    expect(timeline[timeline.length - 1]?.kind).toBe('plan_end');

    const calMap = buildPlanCalendarDayMap([updatedBundle!]);
    expect(calMap.get('2026-01-15')?.milestones.length).toBe(1);
    expect(calMap.get('2026-01-16')?.activePlans.length).toBe(1);

    // Update & Search & Delete
    await updateHolidayPlan(db, created.plan.id, { title: 'Pongal Family Break' });
    const yearPlans = await listPlanBundlesForYear(db, 'guest-local', 2026);
    expect(searchHolidayPlanBundles(yearPlans, 'Family Break').length).toBe(1);

    expect(computePlanCompletionStats([]).percent).toBe(0);

    await deleteHolidayPlan(db, created.plan.id);
    expect((await listAllPlanBundles(db, 'guest-local')).length).toBe(0);
  });
});
