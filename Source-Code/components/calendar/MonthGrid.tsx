import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';
import { DayCell, type CalendarDayData } from './DayCell';

export interface MonthGridProps {
  weekdayLabels?: string[];
  days: CalendarDayData[];
  onSelectDay?: (isoDate: string) => void;
}

const DEFAULT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** 7-column calendar grid chunked cleanly into weeks. */
export function MonthGrid({
  weekdayLabels = DEFAULT_WEEKDAYS,
  days,
  onSelectDay,
}: MonthGridProps) {
  const { theme } = useTheme();
  const { spacing } = theme;

  const weeks: CalendarDayData[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.weekRow}>
        {weekdayLabels.map((label, index) => (
          <View key={`${label}-${index}`} style={styles.weekdayCell}>
            <AppText
              variant="label"
              color={index === 0 || index === 6 ? 'textMuted' : 'textSecondary'}
              align="center"
            >
              {label}
            </AppText>
          </View>
        ))}
      </View>

      {weeks.map((week, rowIdx) => (
        <View key={`week-${rowIdx}`} style={[styles.weekRow, { gap: spacing.xxs }]}>
          {week.map((day) => (
            <DayCell key={day.isoDate} day={day} onSelect={onSelectDay} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekdayCell: {
    flex: 1,
    paddingVertical: 4,
    alignItems: 'center',
  },
});
