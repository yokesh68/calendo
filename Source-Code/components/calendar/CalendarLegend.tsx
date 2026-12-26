import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export interface LegendItem {
  key: string;
  label: string;
  color: string;
  square?: boolean;
}

export interface CalendarLegendProps {
  items?: LegendItem[];
}

/** Semantic dot legend communicating holiday, personal event, and task indicators. */
export function CalendarLegend({ items }: CalendarLegendProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const resolvedItems: LegendItem[] = items ?? [
    { key: 'national', label: 'National', color: colors.gazetted },
    { key: 'state', label: 'State', color: colors.publicHoliday },
    { key: 'restricted', label: 'Restricted', color: colors.restrictedHoliday },
    { key: 'event', label: 'Events', color: colors.personalEvent },
    { key: 'task', label: 'Tasks', color: colors.warning, square: true },
  ];

  return (
    <View style={[styles.wrap, { gap: spacing.md, paddingVertical: spacing.xs }]}>
      {resolvedItems.map((item) => (
        <View key={item.key} style={[styles.item, { gap: spacing.xs }]}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor: item.color,
                borderRadius: item.square ? 2 : 999,
              },
            ]}
          />
          <AppText variant="caption" color="textSecondary">
            {item.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
  },
});
