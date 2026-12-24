import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export interface CalendarHeaderProps {
  monthTitle: string;
  tamilMonthLabel?: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onTodayPress?: () => void;
  todayLabel?: string;
}

/** Month navigation bar with optional bilingual Tamil solar month subtitle. */
export function CalendarHeader({
  monthTitle,
  tamilMonthLabel,
  onPrevMonth,
  onNextMonth,
  onTodayPress,
  todayLabel = 'Today',
}: CalendarHeaderProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View style={[styles.row, { paddingVertical: spacing.sm, gap: spacing.sm }]}>
      <View style={{ flex: 1 }}>
        <AppText variant="h2">{monthTitle}</AppText>
        {tamilMonthLabel ? (
          <AppText variant="caption" color="textSecondary">
            {tamilMonthLabel}
          </AppText>
        ) : null}
      </View>

      {onTodayPress ? (
        <Pressable
          onPress={onTodayPress}
          accessibilityRole="button"
          accessibilityLabel={todayLabel}
          style={[
            styles.todayButton,
            {
              backgroundColor: colors.primarySoft,
              borderRadius: radius.pill,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs + 2,
            },
          ]}
        >
          <AppText variant="label" color="primary">
            {todayLabel}
          </AppText>
        </Pressable>
      ) : null}

      <View style={[styles.navGroup, { gap: spacing.xs }]}>
        <Pressable
          onPress={onPrevMonth}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={[
            styles.iconBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        >
          <AppText variant="subtitle">‹</AppText>
        </Pressable>
        <Pressable
          onPress={onNextMonth}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={[
            styles.iconBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
            },
          ]}
        >
          <AppText variant="subtitle">›</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  todayButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
