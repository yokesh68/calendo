import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export type DayIndicatorKind = 'gazetted' | 'public' | 'restricted' | 'bank' | 'festival' | 'event';

export interface CalendarDayData {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday?: boolean;
  isSelected?: boolean;
  isWeekend?: boolean;
  tamilDayNumber?: number;
  indicators?: DayIndicatorKind[];
  dotColors?: string[];
  taskCount?: number;
  pendingTaskCount?: number;
}

export interface DayCellProps {
  day: CalendarDayData;
  onSelect?: (isoDate: string) => void;
}

/**
 * Interactive calendar grid cell supporting today ring, weekend tint,
 * multi-event color dots, task indicator badge, and Tamil sub-date.
 */
export function DayCell({ day, onSelect }: DayCellProps) {
  const { theme } = useTheme();
  const { colors, radius } = theme;

  const indicatorColorMap: Record<DayIndicatorKind, string> = {
    gazetted: colors.gazetted,
    public: colors.publicHoliday,
    restricted: colors.restrictedHoliday,
    bank: colors.bankHoliday,
    festival: colors.festival,
    event: colors.personalEvent,
  };

  const resolvedDots =
    day.dotColors && day.dotColors.length > 0
      ? day.dotColors.slice(0, 4)
      : (day.indicators ?? []).slice(0, 4).map((kind) => indicatorColorMap[kind]);

  const hasTasks = Boolean(day.taskCount && day.taskCount > 0);
  const bgColor = day.isSelected
    ? colors.primary
    : day.isWeekend && day.inCurrentMonth
      ? colors.weekendTint
      : 'transparent';

  return (
    <Pressable
      onPress={() => onSelect?.(day.isoDate)}
      accessibilityRole="button"
      accessibilityLabel={`Date ${day.isoDate}`}
      accessibilityState={{ selected: Boolean(day.isSelected) }}
      style={({ pressed }) => [
        styles.cell,
        {
          borderRadius: radius.md,
          backgroundColor: bgColor,
          borderWidth: day.isToday && !day.isSelected ? 1.5 : 0,
          borderColor: day.isToday ? colors.primary : 'transparent',
          opacity: pressed ? 0.8 : day.inCurrentMonth ? 1 : 0.35,
        },
      ]}
    >
      <View style={styles.topRow}>
        <AppText
          variant="calendarNumber"
          color={day.isSelected ? 'textOnPrimary' : day.isToday ? 'primary' : 'text'}
        >
          {day.dayNumber}
        </AppText>
        {hasTasks ? (
          <View
            testID={`task-indicator-${day.isoDate}`}
            style={[
              styles.taskMarker,
              {
                backgroundColor: day.isSelected
                  ? colors.textOnPrimary
                  : day.pendingTaskCount && day.pendingTaskCount > 0
                    ? colors.warning
                    : colors.success,
              },
            ]}
          />
        ) : null}
      </View>

      {day.tamilDayNumber !== undefined ? (
        <AppText
          variant="caption"
          style={styles.tamilSub}
          color={day.isSelected ? 'textOnPrimary' : 'textMuted'}
        >
          {day.tamilDayNumber}
        </AppText>
      ) : null}

      {resolvedDots.length > 0 ? (
        <View style={styles.dotRow}>
          {resolvedDots.map((dotHex, idx) => (
            <View
              key={`${day.isoDate}-dot-${idx}`}
              style={[
                styles.dot,
                {
                  backgroundColor: day.isSelected ? colors.textOnPrimary : dotHex,
                },
              ]}
            />
          ))}
        </View>
      ) : (
        <View style={styles.dotPlaceholder} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 2,
  },
  taskMarker: {
    width: 5,
    height: 5,
    borderRadius: 2,
    marginTop: 2,
  },
  tamilSub: {
    fontSize: 10,
    lineHeight: 12,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
    height: 6,
  },
  dotPlaceholder: {
    height: 6,
    marginTop: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 999,
  },
});
