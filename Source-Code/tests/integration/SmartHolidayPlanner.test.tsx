import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { AuthProvider } from '../../contexts/AuthContext';
import { DatabaseProvider } from '../../contexts/DatabaseContext';
import { ThemeProvider } from '../../contexts/ThemeContext';
import type { DatabaseAdapter, SqlBindValue } from '../../database/sqliteClient';
import { SmartHolidayPlanner } from '../../features/planner/SmartHolidayPlanner';
import type {
  PlanItemRecord,
  PlanReminderRecord,
  SmartHolidayPlanRecord,
} from '../../types/calendar';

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

function makePlannerMockDb(): DatabaseAdapter {
  const migrations = new Set<number>([1, 2, 3, 4, 5, 6]);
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
          anchorHolidayId: null,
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
      } else if (sql.includes('UPDATE holiday_plans SET status = ?')) {
        const target = plans.find((p) => p.id === String(params[2]));
        if (target) target.status = String(params[0]) as SmartHolidayPlanRecord['status'];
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
        }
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
      }
      return { changes: 1 };
    },
    getFirstAsync: async <T,>(sql: string, params: SqlBindValue[] = []): Promise<T | null> => {
      if (sql.includes('FROM schema_migrations')) {
        const ver = Number(sql.match(/version = (\d+)/)?.[1] ?? 1);
        return (migrations.has(ver) ? { version: ver } : null) as T | null;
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
        return items
          .filter((i) => i.planId === String(params[0]) && !i.deletedAt)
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
        return items
          .filter((i) => !i.deletedAt)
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
      if (sql.includes('FROM plan_reminders')) {
        return reminders
          .filter((r) => !r.deletedAt)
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

describe('SmartHolidayPlanner Integration (Phase 13)', () => {
  test('renders 5 plan templates, creates plan from template, adds task/milestone/reminder, tracks completion, and switches to Timeline & Calendar views', async () => {
    const db = makePlannerMockDb();
    const onOpenMainCalendar = jest.fn();

    const {
      findByText,
      getAllByText,
      getByLabelText,
      getByPlaceholderText,
      getByText,
    } = await render(
      <ThemeProvider initialMode="light">
        <DatabaseProvider adapter={db}>
          <AuthProvider>
            <SmartHolidayPlanner onOpenMainCalendar={onOpenMainCalendar} />
          </AuthProvider>
        </DatabaseProvider>
      </ThemeProvider>,
    );

    // 1. All 5 templates rendered
    expect(await findByText('Pongal Holiday Plan')).toBeTruthy();
    expect(getByText('Summer Vacation Plan')).toBeTruthy();
    expect(getByText('Family Holiday Plan')).toBeTruthy();
    expect(getByText('Festival Preparation Plan')).toBeTruthy();
    expect(getByText('Personal Holiday Plan')).toBeTruthy();

    // 2. Select Pongal template & customize name/description
    await fireEvent.press(getByLabelText('Use template Pongal Holiday Plan'));
    await fireEvent.changeText(
      getByPlaceholderText('Pongal Village Trip, Ooty Summer Break...'),
      'Madurai Pongal 2026',
    );
    await fireEvent.press(getByText('Save Plan'));

    // Auto-opened workspace for new plan
    expect(await findByText('Completion Progress')).toBeTruthy();

    // 3. Add extra Task, Milestone, and Reminder inside PlanDetailWorkspace
    await fireEvent.changeText(
      getByPlaceholderText('Pack luggage, book cab...'),
      'Pack silk saree & dhoti',
    );
    await fireEvent.press(getByText('+ Add Task'));
    expect(await findByText('Pack silk saree & dhoti')).toBeTruthy();

    const milestoneTab = getAllByText('Milestone');
    await fireEvent.press(milestoneTab[0]!);
    await fireEvent.changeText(
      getByPlaceholderText('Book tickets confirmed, Pooja day...'),
      'Mattu Pongal Temple Visit',
    );
    await fireEvent.press(getByText('+ Add Milestone'));
    expect(await findByText('Mattu Pongal Temple Visit')).toBeTruthy();

    await fireEvent.changeText(
      getByPlaceholderText('Pack bags / Confirm tickets'),
      'Buy banana leaves early',
    );
    await fireEvent.press(getByText('+ Add Reminder'));
    expect(await findByText('Buy banana leaves early')).toBeTruthy();

    // Toggle completion on newly added task
    await fireEvent.press(getByLabelText('Toggle task Pack silk saree & dhoti'));
    expect(await findByText(/1\/7 items/)).toBeTruthy();

    await fireEvent.press(getByText('Close'));

    // 4. Switch to Timeline View
    await fireEvent.press(getByText('Timeline'));
    expect(await findByText(/Chronological Plan Timeline/)).toBeTruthy();
    expect(getByText('Madurai Pongal 2026 Starts')).toBeTruthy();

    // 5. Switch to Calendar View inside Smart Planner
    await fireEvent.press(getByText('Calendar'));
    expect(await findByText('PLANS ON SELECTED DAY')).toBeTruthy();
    expect(getAllByText('Madurai Pongal 2026').length).toBeGreaterThanOrEqual(1);
    await fireEvent.press(getByText('Full Calendar'));
    expect(onOpenMainCalendar).toHaveBeenCalledWith('2026-01-14');
  });
});
