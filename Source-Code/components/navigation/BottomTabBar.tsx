import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';

export interface BottomTabItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

export interface BottomTabBarProps {
  items: BottomTabItem[];
  activeKey: string;
  onSelect: (key: string) => void;
}

/** Calendo bottom navigation bar adhering to theme surfaces and active cobalt highlight. */
export function BottomTabBar({ items, activeKey, onSelect }: BottomTabBarProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          minHeight: spacing.tabBarHeight,
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.tabBarBorder,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
        },
      ]}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelect(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={item.label}
            style={[
              styles.tab,
              {
                borderRadius: radius.md,
                backgroundColor: isActive ? colors.primarySoft : 'transparent',
                paddingVertical: spacing.xs,
              },
            ]}
          >
            <View style={styles.iconWrap}>
              {item.icon}
              {item.badgeCount && item.badgeCount > 0 ? (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: colors.warning, borderRadius: radius.pill },
                  ]}
                >
                  <AppText variant="caption" style={styles.badgeText} color="textOnPrimary">
                    {item.badgeCount > 9 ? '9+' : item.badgeCount}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText
              variant="label"
              color={isActive ? 'primary' : 'textMuted'}
              numberOfLines={1}
            >
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
  },
});
