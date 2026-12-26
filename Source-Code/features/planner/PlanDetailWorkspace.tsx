import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Badge, BottomSheet, Button, Card, Chip, Input } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { validatePlanReminderInput } from '../../services/planner/smartPlannerService';
import type {
  PlanItemType,
  SmartHolidayPlanBundle,
  TaskPriority,
} from '../../types/calendar';
import { formatCivilDisplayDate } from '../../utils/calendarDateUtils';

export interface PlanDetailWorkspaceProps {
  visible: boolean;
  bundle: SmartHolidayPlanBundle | null;
  onClose: () => void;
  onEditPlan: (bundle: SmartHolidayPlanBundle) => void;
  onDeletePlan: (bundle: SmartHolidayPlanBundle) => void;
  onOpenInCalendar: (startDate: string) => void;
  onAddItem: (
    planId: string,
    payload: {
      itemType: PlanItemType;
      title: string;
      targetDate: string;
      priority: TaskPriority;
    },
  ) => Promise<void>;
  onToggleItem: (itemId: string) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onAddReminder: (
    planId: string,
    payload: { label: string; remindDate: string; remindTime: string },
  ) => Promise<void>;
  onToggleReminder: (reminderId: string) => Promise<void>;
  onDeleteReminder: (reminderId: string) => Promise<void>;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export function PlanDetailWorkspace({
  visible,
  bundle,
  onClose,
  onEditPlan,
  onDeletePlan,
  onOpenInCalendar,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}: PlanDetailWorkspaceProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const [itemType, setItemType] = useState<PlanItemType>('task');
  const [itemTitle, setItemTitle] = useState('');
  const [itemDate, setItemDate] = useState('');
  const [itemPriority, setItemPriority] = useState<TaskPriority>('medium');
  const [itemErr, setItemErr] = useState<string | null>(null);

  const [remLabel, setRemLabel] = useState('');
  const [remDate, setRemDate] = useState('');
  const [remTime, setRemTime] = useState('09:00');
  const [remErr, setRemErr] = useState<string | null>(null);

  if (!bundle) return null;

  const { plan, tasks, milestones, reminders, completion } = bundle;

  const handleCreateItem = async () => {
    if (!itemTitle.trim()) {
      setItemErr(`Enter a ${itemType} title.`);
      return;
    }
    const targetDate = itemDate.trim() || plan.startDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setItemErr('Target date must be in YYYY-MM-DD format.');
      return;
    }
    setItemErr(null);
    await onAddItem(plan.id, {
      itemType,
      title: itemTitle.trim(),
      targetDate,
      priority: itemPriority,
    });
    setItemTitle('');
    setItemDate('');
  };

  const handleCreateReminder = async () => {
    const resolvedDate = remDate.trim() || plan.startDate;
    const err = validatePlanReminderInput({
      label: remLabel,
      remindDate: resolvedDate,
      remindTime: remTime,
    });
    if (err) {
      setRemErr(err);
      return;
    }
    setRemErr(null);
    await onAddReminder(plan.id, {
      label: remLabel.trim(),
      remindDate: resolvedDate,
      remindTime: remTime.trim(),
    });
    setRemLabel('');
    setRemDate('');
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={plan.title}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <View style={styles.chipRow}>
          <Badge label={`Priority: ${plan.priority.toUpperCase()}`} tone="warning" />
          <Badge
            label={plan.status === 'completed' ? 'Completed' : 'Active Plan'}
            tone={plan.status === 'completed' ? 'success' : 'primary'}
            dotColor={plan.colorHex}
          />
          <Badge label={`${completion.percent}% Done`} tone="secondary" />
        </View>

        <AppText variant="body" color="textSecondary">
          {formatCivilDisplayDate(plan.startDate)} → {formatCivilDisplayDate(plan.endDate)}
        </AppText>

        {plan.description ? <AppText variant="body">{plan.description}</AppText> : null}

        {/* Completion Progress Bar */}
        <Card variant="outlined" style={{ gap: spacing.xs }}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Completion Progress</AppText>
            <AppText variant="caption" color="primary">
              {completion.completedItems}/{completion.totalItems} items ({completion.percent}%)
            </AppText>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${completion.percent}%`,
                  backgroundColor: completion.percent === 100 ? colors.success : plan.colorHex,
                  borderRadius: radius.pill,
                },
              ]}
            />
          </View>
          <AppText variant="caption" color="textMuted">
            Tasks: {completion.tasksCompleted}/{completion.tasksTotal} · Milestones:{' '}
            {completion.milestonesCompleted}/{completion.milestonesTotal}
          </AppText>
        </Card>

        {/* Add Task or Milestone */}
        <Card variant="outlined" style={{ gap: spacing.xs }}>
          <AppText variant="bodyStrong">Add Task or Milestone</AppText>
          <View style={styles.chipRow}>
            <Chip
              label="Task"
              selected={itemType === 'task'}
              onPress={() => setItemType('task')}
            />
            <Chip
              label="Milestone"
              selected={itemType === 'milestone'}
              onPress={() => setItemType('milestone')}
            />
          </View>
          {itemErr ? (
            <AppText variant="caption" color="error">
              {itemErr}
            </AppText>
          ) : null}
          <Input
            label={itemType === 'milestone' ? 'Milestone Title' : 'Task Title'}
            value={itemTitle}
            onChangeText={setItemTitle}
            placeholder={
              itemType === 'milestone'
                ? 'Book tickets confirmed, Pooja day...'
                : 'Pack luggage, book cab...'
            }
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Input
                label="Target Date"
                value={itemDate}
                onChangeText={setItemDate}
                placeholder={plan.startDate}
              />
            </View>
            <View style={{ flex: 1, justifyContent: 'flex-end', gap: 4 }}>
              <AppText variant="caption" color="textSecondary">
                Priority
              </AppText>
              <View style={styles.chipRow}>
                {PRIORITIES.map((p) => (
                  <Chip
                    key={p}
                    label={p}
                    selected={itemPriority === p}
                    onPress={() => setItemPriority(p)}
                  />
                ))}
              </View>
            </View>
          </View>
          <Button
            title={itemType === 'milestone' ? '+ Add Milestone' : '+ Add Task'}
            size="sm"
            onPress={() => void handleCreateItem()}
          />
        </Card>

        {/* Milestones List */}
        <View style={{ gap: spacing.xs }}>
          <AppText variant="h3">Milestones ({milestones.length})</AppText>
          {milestones.length === 0 ? (
            <AppText variant="caption" color="textMuted">
              No milestones yet. Add a key checkpoint above.
            </AppText>
          ) : (
            milestones.map((m) => (
              <Card key={m.id} variant="outlined" style={styles.itemRow}>
                <Pressable
                  onPress={() => void onToggleItem(m.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Toggle milestone ${m.title}`}
                  style={[
                    styles.checkCircle,
                    {
                      borderColor: m.isCompleted ? colors.success : colors.warning,
                      backgroundColor: m.isCompleted ? colors.success : 'transparent',
                    },
                  ]}
                >
                  {m.isCompleted ? (
                    <AppText variant="label" style={{ color: '#FFFFFF' }}>
                      ✓
                    </AppText>
                  ) : null}
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText
                    variant="bodyStrong"
                    style={m.isCompleted ? styles.strikethrough : undefined}
                  >
                    {m.title}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {m.targetDate ?? plan.startDate} · {m.priority.toUpperCase()}
                  </AppText>
                </View>
                <Button title="Remove" size="sm" variant="ghost" onPress={() => void onDeleteItem(m.id)} />
              </Card>
            ))
          )}
        </View>

        {/* Tasks List */}
        <View style={{ gap: spacing.xs }}>
          <AppText variant="h3">Tasks ({tasks.length})</AppText>
          {tasks.length === 0 ? (
            <AppText variant="caption" color="textMuted">
              No tasks added yet.
            </AppText>
          ) : (
            tasks.map((t) => (
              <Card key={t.id} variant="outlined" style={styles.itemRow}>
                <Pressable
                  onPress={() => void onToggleItem(t.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Toggle task ${t.title}`}
                  style={[
                    styles.checkCircle,
                    {
                      borderColor: t.isCompleted ? colors.success : colors.primary,
                      backgroundColor: t.isCompleted ? colors.success : 'transparent',
                    },
                  ]}
                >
                  {t.isCompleted ? (
                    <AppText variant="label" style={{ color: '#FFFFFF' }}>
                      ✓
                    </AppText>
                  ) : null}
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText
                    variant="body"
                    style={t.isCompleted ? styles.strikethrough : undefined}
                  >
                    {t.title}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {t.targetDate ?? plan.startDate} · {t.priority.toUpperCase()}
                  </AppText>
                </View>
                <Button title="Remove" size="sm" variant="ghost" onPress={() => void onDeleteItem(t.id)} />
              </Card>
            ))
          )}
        </View>

        {/* Reminders Section */}
        <Card variant="outlined" style={{ gap: spacing.xs }}>
          <AppText variant="bodyStrong">Plan Reminders ({reminders.length})</AppText>
          {remErr ? (
            <AppText variant="caption" color="error">
              {remErr}
            </AppText>
          ) : null}
          <Input
            label="Reminder Label"
            value={remLabel}
            onChangeText={setRemLabel}
            placeholder="Pack bags / Confirm tickets"
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Input
                label="Reminder Date"
                value={remDate}
                onChangeText={setRemDate}
                placeholder={plan.startDate}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="Time (HH:mm)"
                value={remTime}
                onChangeText={setRemTime}
                placeholder="09:00"
              />
            </View>
          </View>
          <Button
            title="+ Add Reminder"
            size="sm"
            variant="outline"
            onPress={() => void handleCreateReminder()}
          />

          {reminders.map((r) => (
            <View
              key={r.id}
              style={[
                styles.reminderRow,
                { borderColor: colors.border, borderRadius: radius.sm },
              ]}
            >
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{r.label}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {r.remindDate} at {r.remindTime}
                </AppText>
              </View>
              <Button
                title={r.isEnabled ? 'On' : 'Paused'}
                size="sm"
                variant="outline"
                onPress={() => void onToggleReminder(r.id)}
              />
              <Button
                title="Remove"
                size="sm"
                variant="ghost"
                onPress={() => void onDeleteReminder(r.id)}
              />
            </View>
          ))}
        </Card>

        {/* Bottom Workspace Actions */}
        <View style={styles.actionsWrap}>
          <Button
            title="View in Calendar"
            variant="secondary"
            size="sm"
            onPress={() => {
              onClose();
              onOpenInCalendar(plan.startDate);
            }}
          />
          <Button
            title="Edit Plan"
            variant="outline"
            size="sm"
            onPress={() => {
              onClose();
              onEditPlan(bundle);
            }}
          />
          <Button
            title="Delete Plan"
            variant="outline"
            size="sm"
            onPress={() => onDeletePlan(bundle)}
          />
          <Button title="Close" variant="ghost" size="sm" onPress={onClose} />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  progressTrack: {
    height: 8,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    opacity: 0.65,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
    marginBottom: 14,
  },
});
