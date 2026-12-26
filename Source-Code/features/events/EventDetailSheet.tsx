import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, BottomSheet, Button, Card } from '../../components';
import { useTheme } from '../../hooks/useTheme';
import {
  formatReminderMinutesLabel,
  formatRepeatFrequencyLabel,
} from '../../services/events/personalEventService';
import type { HolidayRecord, PersonalEventRecord } from '../../types/calendar';
import { formatCivilDisplayDate } from '../../utils/calendarDateUtils';

export interface EventDetailSheetProps {
  visible: boolean;
  event: PersonalEventRecord | null;
  overlappingHolidays?: HolidayRecord[];
  onClose: () => void;
  onEdit?: (event: PersonalEventRecord) => void;
  onDuplicate?: (event: PersonalEventRecord) => void;
  onDelete?: (event: PersonalEventRecord) => void;
}

/**
 * Full event inspection sheet showing all 11 personal event properties,
 * holiday overlap alert, and Edit / Duplicate / Delete actions.
 */
export function EventDetailSheet({
  visible,
  event,
  overlappingHolidays = [],
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
}: EventDetailSheetProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <BottomSheet
      visible={visible}
      title={event?.title ?? ''}
      subtitle={event ? formatCivilDisplayDate(event.startDate) : ''}
      onClose={onClose}
      footer={
        <Button title="Close" variant="outline" size="sm" onPress={onClose} />
      }
    >
      {event ? (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.chipWrap}>
            <View style={[styles.swatchLg, { backgroundColor: event.colorHex }]} />
            <Badge label="Personal Event" tone="secondary" />
            <Badge label={event.category.toUpperCase()} tone="primary" />
            <Badge
              label={
                event.isAllDay
                  ? 'All Day'
                  : `${event.startTime ?? '—'}${event.endTime ? ` – ${event.endTime}` : ''}`
              }
              tone="neutral"
            />
          </View>

          <Card variant="filled" style={{ gap: spacing.xs }}>
            <AppText variant="bodyStrong">Schedule & Settings</AppText>
            <AppText variant="caption" color="textSecondary">
              Dates: {event.startDate}
              {event.endDate && event.endDate !== event.startDate ? ` to ${event.endDate}` : ''}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Reminder: {formatReminderMinutesLabel(event.reminderMinutes)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Repeat: {formatRepeatFrequencyLabel(event.repeatFrequency)}
            </AppText>
            {event.location ? (
              <AppText variant="caption" color="textSecondary">
                Location: {event.location}
              </AppText>
            ) : null}
          </Card>

          <View style={{ gap: spacing.xxs }}>
            <AppText variant="label" color="textMuted">
              DESCRIPTION
            </AppText>
            <AppText variant="body" color={event.notes ? 'text' : 'textMuted'}>
              {event.notes || 'No description added.'}
            </AppText>
          </View>

          {overlappingHolidays.length > 0 ? (
            <Card
              variant="outlined"
              style={{ borderColor: colors.warning, backgroundColor: colors.warningSoft }}
            >
              <AppText variant="caption" color="warning">
                Holiday Overlap: {overlappingHolidays[0]!.titleEn} (official holiday remains separate)
              </AppText>
            </Card>
          ) : null}

          <View style={[styles.chipWrap, { marginTop: spacing.xs }]}>
            {onEdit ? (
              <Button title="Edit" variant="primary" size="sm" onPress={() => onEdit(event)} />
            ) : null}
            {onDuplicate ? (
              <Button
                title="Duplicate"
                variant="secondary"
                size="sm"
                onPress={() => onDuplicate(event)}
              />
            ) : null}
            {onDelete ? (
              <Button title="Delete" variant="danger" size="sm" onPress={() => onDelete(event)} />
            ) : null}
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  swatchLg: {
    width: 14,
    height: 14,
    borderRadius: 999,
  },
});
