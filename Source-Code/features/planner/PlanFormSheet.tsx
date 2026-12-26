import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Badge, BottomSheet, Button, Chip, Input } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import {
  PLAN_COLORS,
  validateHolidayPlanInput,
  type PlanTemplateDraft,
} from '../../services/planner/smartPlannerService';
import type {
  PlanItemType,
  PlanTemplateId,
  SmartHolidayPlanRecord,
  TaskPriority,
} from '../../types/calendar';
import { addDaysCivil } from '../../utils/calendarDateUtils';

export interface PlanFormSubmitPayload {
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  priority: TaskPriority;
  colorHex: string;
  templateId: PlanTemplateId | null;
  starterItems?: Array<{
    itemType: PlanItemType;
    title: string;
    targetDate: string;
    priority: TaskPriority;
  }>;
  starterReminder?: {
    label: string;
    remindDate: string;
    remindTime: string;
    leadDays: number;
  } | null;
}

export interface PlanFormSheetProps {
  visible: boolean;
  onClose: () => void;
  defaultDateIso: string;
  editingPlan?: SmartHolidayPlanRecord | null;
  templateDraft?: PlanTemplateDraft | null;
  onSubmit: (payload: PlanFormSubmitPayload) => Promise<void>;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export function PlanFormSheet({
  visible,
  onClose,
  defaultDateIso,
  editingPlan,
  templateDraft,
  onSubmit,
}: PlanFormSheetProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(defaultDateIso);
  const [endDate, setEndDate] = useState(defaultDateIso);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [colorHex, setColorHex] = useState<string>(PLAN_COLORS[0].hex);
  const [templateId, setTemplateId] = useState<PlanTemplateId | null>(null);

  const [starterItems, setStarterItems] = useState<
    Array<{ itemType: PlanItemType; title: string; targetDate: string; priority: TaskPriority }>
  >([]);
  const [quickItemTitle, setQuickItemTitle] = useState('');
  const [quickItemType, setQuickItemType] = useState<PlanItemType>('task');

  const [reminderLabel, setReminderLabel] = useState('');
  const [reminderDate, setReminderDate] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (editingPlan) {
      setTitle(editingPlan.title);
      setDescription(editingPlan.description ?? '');
      setStartDate(editingPlan.startDate);
      setEndDate(editingPlan.endDate);
      setPriority(editingPlan.priority);
      setColorHex(editingPlan.colorHex || PLAN_COLORS[0].hex);
      setTemplateId(editingPlan.templateId);
      setStarterItems([]);
      setReminderLabel('');
      setReminderDate('');
    } else if (templateDraft) {
      setTitle(templateDraft.title);
      setDescription(templateDraft.description);
      setStartDate(templateDraft.startDate);
      setEndDate(templateDraft.endDate);
      setPriority(templateDraft.priority);
      setColorHex(templateDraft.colorHex);
      setTemplateId(templateDraft.templateId);
      setStarterItems(templateDraft.starterItems);
      setReminderLabel(templateDraft.starterReminder.label);
      setReminderDate(templateDraft.starterReminder.remindDate);
    } else {
      setTitle('');
      setDescription('');
      setStartDate(defaultDateIso);
      setEndDate(addDaysCivil(defaultDateIso, 2));
      setPriority('medium');
      setColorHex(PLAN_COLORS[0].hex);
      setTemplateId(null);
      setStarterItems([]);
      setReminderLabel('');
      setReminderDate(addDaysCivil(defaultDateIso, -1));
    }
    setQuickItemTitle('');
    setQuickItemType('task');
    setError(null);
  }, [visible, editingPlan, templateDraft, defaultDateIso]);

  const handleApplySpanDays = (days: number) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
      setEndDate(addDaysCivil(startDate.trim(), Math.max(0, days - 1)));
    }
  };

  const handleAddStarterItem = () => {
    if (!quickItemTitle.trim()) return;
    const itemDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())
      ? startDate.trim()
      : defaultDateIso;
    setStarterItems((prev) => [
      ...prev,
      {
        itemType: quickItemType,
        title: quickItemTitle.trim(),
        targetDate: itemDate,
        priority,
      },
    ]);
    setQuickItemTitle('');
  };

  const handleSave = async () => {
    const errMsg = validateHolidayPlanInput({ title, startDate, endDate });
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        priority,
        colorHex,
        templateId,
        starterItems: editingPlan ? undefined : starterItems,
        starterReminder:
          !editingPlan && reminderLabel.trim() && /^\d{4}-\d{2}-\d{2}$/.test(reminderDate.trim())
            ? {
                label: reminderLabel.trim(),
                remindDate: reminderDate.trim(),
                remindTime: '09:00',
                leadDays: templateDraft?.starterReminder.leadDays ?? 1,
              }
            : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save holiday plan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editingPlan ? 'Edit Holiday Plan' : 'Create Holiday Plan'}
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {templateDraft && !editingPlan ? (
          <View style={styles.rowBetween}>
            <Badge label={`Template: ${templateDraft.title}`} tone="primary" dotColor={colorHex} />
          </View>
        ) : null}

        {error ? (
          <AppText variant="caption" color="error">
            {error}
          </AppText>
        ) : null}

        <Input
          label="Plan Name"
          value={title}
          onChangeText={setTitle}
          placeholder="Pongal Village Trip, Ooty Summer Break..."
        />

        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Goals, travel notes, and celebration outline..."
          multiline
          numberOfLines={2}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="Start Date"
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={styles.half}>
            <Input
              label="End Date"
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color="textSecondary">
            Quick Duration
          </AppText>
          <View style={styles.chipWrap}>
            {[2, 4, 7].map((d) => (
              <Chip key={d} label={`${d} Days`} onPress={() => handleApplySpanDays(d)} />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color="textSecondary">
            Priority
          </AppText>
          <View style={styles.chipWrap}>
            {PRIORITIES.map((p) => (
              <Chip
                key={p}
                label={p.toUpperCase()}
                selected={priority === p}
                onPress={() => setPriority(p)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <AppText variant="caption" color="textSecondary">
            Plan Color
          </AppText>
          <View style={styles.chipWrap}>
            {PLAN_COLORS.map((c) => (
              <Pressable
                key={c.hex}
                onPress={() => setColorHex(c.hex)}
                accessibilityRole="button"
                accessibilityLabel={`Plan color ${c.label}`}
                style={[
                  styles.colorChip,
                  {
                    borderColor: colorHex === c.hex ? c.hex : colors.border,
                    backgroundColor: colorHex === c.hex ? `${c.hex}18` : colors.surface,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: c.hex }]} />
                <AppText variant="caption">{c.label}</AppText>
              </Pressable>
            ))}
          </View>
        </View>

        {!editingPlan ? (
          <>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color="textSecondary">
                Starter Tasks & Milestones ({starterItems.length})
              </AppText>
              <View style={styles.chipWrap}>
                <Chip
                  label="Task"
                  selected={quickItemType === 'task'}
                  onPress={() => setQuickItemType('task')}
                />
                <Chip
                  label="Milestone"
                  selected={quickItemType === 'milestone'}
                  onPress={() => setQuickItemType('milestone')}
                />
              </View>
              <View style={styles.inlineAddRow}>
                <View style={{ flex: 1 }}>
                  <Input
                    value={quickItemTitle}
                    onChangeText={setQuickItemTitle}
                    placeholder="Add initial task or milestone..."
                  />
                </View>
                <Button title="Add" size="sm" variant="outline" onPress={handleAddStarterItem} />
              </View>
              {starterItems.map((item, idx) => (
                <View
                  key={`${item.title}-${idx}`}
                  style={[
                    styles.starterRow,
                    { borderColor: colors.border, borderRadius: radius.sm },
                  ]}
                >
                  <Badge
                    label={item.itemType === 'milestone' ? 'Milestone' : 'Task'}
                    tone={item.itemType === 'milestone' ? 'warning' : 'primary'}
                  />
                  <AppText variant="caption" style={{ flex: 1 }} numberOfLines={1}>
                    {item.title}
                  </AppText>
                  <Button
                    title="Remove"
                    size="sm"
                    variant="ghost"
                    onPress={() =>
                      setStarterItems((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                    }
                  />
                </View>
              ))}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1.4 }}>
                <Input
                  label="Initial Reminder"
                  value={reminderLabel}
                  onChangeText={setReminderLabel}
                  placeholder="Optional reminder note..."
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Remind Date"
                  value={reminderDate}
                  onChangeText={setReminderDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
            </View>
          </>
        ) : null}

        <View style={styles.actionsRow}>
          <View style={{ flex: 1 }}>
            <Button title="Cancel" variant="outline" onPress={onClose} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={editingPlan ? 'Update Plan' : 'Save Plan'}
              onPress={() => void handleSave()}
              loading={saving}
              fullWidth
            />
          </View>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  half: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  inlineAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 12,
  },
});
