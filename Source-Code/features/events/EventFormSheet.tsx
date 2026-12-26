import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText, BottomSheet, Button, Chip, Input } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { validatePersonalEventForm } from '../../services/events/personalEventService';
import type {
  EventRepeatFrequency,
  PersonalEventCategory,
  PersonalEventRecord,
} from '../../types/calendar';

export interface EventFormSubmitPayload {
  title: string;
  notes: string | null;
  location: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  isAllDay: boolean;
  category: PersonalEventCategory;
  colorHex: string;
  reminderMinutes: number | null;
  repeatFrequency: EventRepeatFrequency;
}

export interface EventFormSheetProps {
  visible: boolean;
  editingEvent?: PersonalEventRecord | null;
  defaultDateIso: string;
  onClose: () => void;
  onSubmit: (payload: EventFormSubmitPayload) => Promise<void>;
}

export const EVENT_CATEGORIES: { value: PersonalEventCategory; label: string }[] = [
  { value: 'personal', label: 'Personal' },
  { value: 'family', label: 'Family' },
  { value: 'work', label: 'Work' },
  { value: 'travel', label: 'Travel' },
  { value: 'health', label: 'Health' },
  { value: 'observance', label: 'Observance' },
];

export const EVENT_COLOR_OPTIONS = [
  { label: 'Cobalt', hex: '#2563EB' },
  { label: 'Emerald', hex: '#16A34A' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Violet', hex: '#7C3AED' },
  { label: 'Teal', hex: '#0F766E' },
  { label: 'Crimson', hex: '#DC2626' },
];

export const REMINDER_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'None' },
  { value: 0, label: 'At time' },
  { value: 15, label: '15m before' },
  { value: 60, label: '1h before' },
  { value: 1440, label: '1d before' },
];

export const REPEAT_OPTIONS: { value: EventRepeatFrequency; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export function EventFormSheet({
  visible,
  editingEvent,
  defaultDateIso,
  onClose,
  onSubmit,
}: EventFormSheetProps) {
  const { theme } = useTheme();
  const { spacing } = theme;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState(defaultDateIso);
  const [endDate, setEndDate] = useState(defaultDateIso);
  const [isAllDay, setIsAllDay] = useState(true);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<PersonalEventCategory>('personal');
  const [colorHex, setColorHex] = useState(EVENT_COLOR_OPTIONS[0]!.hex);
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(60);
  const [repeatFrequency, setRepeatFrequency] = useState<EventRepeatFrequency>('none');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDescription(editingEvent.notes ?? '');
      setLocation(editingEvent.location ?? '');
      setStartDate(editingEvent.startDate);
      setEndDate(editingEvent.endDate || editingEvent.startDate);
      setIsAllDay(editingEvent.isAllDay);
      setStartTime(editingEvent.startTime ?? '09:00');
      setEndTime(editingEvent.endTime ?? '10:00');
      setCategory((editingEvent.category as PersonalEventCategory) || 'personal');
      setColorHex(editingEvent.colorHex || EVENT_COLOR_OPTIONS[0]!.hex);
      setReminderMinutes(editingEvent.reminderMinutes ?? null);
      setRepeatFrequency(editingEvent.repeatFrequency ?? 'none');
    } else {
      setTitle('');
      setDescription('');
      setLocation('');
      setStartDate(defaultDateIso);
      setEndDate(defaultDateIso);
      setIsAllDay(true);
      setStartTime('09:00');
      setEndTime('10:00');
      setCategory('personal');
      setColorHex(EVENT_COLOR_OPTIONS[0]!.hex);
      setReminderMinutes(60);
      setRepeatFrequency('none');
    }
  }, [visible, editingEvent, defaultDateIso]);

  const handleSubmit = async () => {
    const validationErr = validatePersonalEventForm({
      title,
      startDate,
      endDate,
      isAllDay,
      startTime,
      endTime,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        notes: description.trim() || null,
        location: location.trim() || null,
        startDate: startDate.trim(),
        endDate: endDate.trim() || startDate.trim(),
        startTime: isAllDay ? null : startTime.trim() || null,
        endTime: isAllDay ? null : endTime.trim() || null,
        isAllDay,
        category,
        colorHex,
        reminderMinutes,
        repeatFrequency,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={editingEvent ? 'Edit Personal Event' : 'Create Personal Event'}
      subtitle="Stored privately in your personal calendar"
      onClose={onClose}
      footer={
        <>
          <Button title="Cancel" variant="outline" size="sm" onPress={onClose} />
          <Button
            title={editingEvent ? 'Update Event' : 'Save Event'}
            variant="primary"
            size="sm"
            loading={saving}
            onPress={() => void handleSubmit()}
          />
        </>
      }
    >
      {error ? (
        <AppText variant="caption" color="error">
          {error}
        </AppText>
      ) : null}

      <Input
        label="Event Title"
        value={title}
        onChangeText={setTitle}
        placeholder="Family Trip, Doctor Visit, Team Offsite..."
      />

      <Input
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="Agenda, notes, or checklist..."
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

      <View style={styles.switchRow}>
        <AppText variant="bodyStrong">All Day Event</AppText>
        <Switch
          accessibilityLabel="Toggle all day event"
          value={isAllDay}
          onValueChange={setIsAllDay}
        />
      </View>

      {!isAllDay ? (
        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="Start Time (HH:mm)"
              value={startTime}
              onChangeText={setStartTime}
              placeholder="09:00"
            />
          </View>
          <View style={styles.half}>
            <Input
              label="End Time (HH:mm)"
              value={endTime}
              onChangeText={setEndTime}
              placeholder="10:00"
            />
          </View>
        </View>
      ) : null}

      <Input
        label="Location (Optional)"
        value={location}
        onChangeText={setLocation}
        placeholder="Chennai, Madurai..."
      />

      <View style={{ gap: spacing.xs }}>
        <AppText variant="label">Event Category</AppText>
        <View style={styles.chipWrap}>
          {EVENT_CATEGORIES.map((c) => (
            <Chip
              key={c.value}
              label={c.label}
              selected={category === c.value}
              onPress={() => setCategory(c.value)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="label">Color</AppText>
        <View style={styles.chipWrap}>
          {EVENT_COLOR_OPTIONS.map((c) => (
            <Chip
              key={c.hex}
              label={c.label}
              selected={colorHex === c.hex}
              onPress={() => setColorHex(c.hex)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="label">Reminder</AppText>
        <View style={styles.chipWrap}>
          {REMINDER_OPTIONS.map((r) => (
            <Chip
              key={String(r.value)}
              label={r.label}
              selected={reminderMinutes === r.value}
              onPress={() => setReminderMinutes(r.value)}
            />
          ))}
        </View>
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="label">Repeat Frequency</AppText>
        <View style={styles.chipWrap}>
          {REPEAT_OPTIONS.map((rep) => (
            <Chip
              key={rep.value}
              label={rep.label}
              selected={repeatFrequency === rep.value}
              onPress={() => setRepeatFrequency(rep.value)}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
