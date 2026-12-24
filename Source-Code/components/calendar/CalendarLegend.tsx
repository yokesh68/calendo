import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export interface LegendItem {
  key: string;
  label: string;
  color: string;
}

export interface CalendarLegendProps {
  items?: LegendItem[];
}

/** Semantic dot legend communicating holiday & personal event color meanings. */
export function CalendarLegend({ items }: CalendarLegendProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const resolvedItems: LegendItem[] = items ?? [
    { key: 'public', label: 'Public', color: colors.publicHoliday },
    { key: 'gazetted', label: 'Gazetted', color: colors.gazetted },
    { key: 'restricted', label: 'Restricted (RL)', color: colors.restrictedHoliday },
    { key: 'bank', label: 'Bank', color: colors.bankHoliday },
    { key: 'event', label: 'Personal', color: colors.personalEvent },
  ];

  return (
    <View style={[styles.wrap, { gap: spacing.md, paddingVertical: spacing.xs }]}>
      {resolvedItems.map((item) => (
        <View key={item.key} style={[styles.item, { gap: spacing.xs }]}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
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
    borderRadius: 999,
  },
});
