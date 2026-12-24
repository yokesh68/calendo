import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export interface SegmentedTabOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SegmentedTabsProps<T extends string = string> {
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (nextValue: T) => void;
}

/** Pill segmented switcher for Calendar views (Month, Week, Agenda, Year) and filters. */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
}: SegmentedTabsProps<T>) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: colors.surfaceMuted,
          borderRadius: radius.md,
          padding: spacing.xxs + 1,
          gap: spacing.xxs,
        },
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.option,
              {
                borderRadius: radius.sm,
                backgroundColor: active ? colors.surface : 'transparent',
                paddingVertical: spacing.xs + 2,
                paddingHorizontal: spacing.sm,
              },
              active ? theme.shadows.sm : undefined,
            ]}
          >
            <AppText
              variant="label"
              color={active ? 'primary' : 'textSecondary'}
              numberOfLines={1}
            >
              {opt.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
