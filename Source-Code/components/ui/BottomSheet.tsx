import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';

export interface BottomSheetProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Calendo bottom sheet for day inspection, filter drawers, and quick forms.
 * Supports keyboard avoidance, handle bar, backdrop tap close, and dark theme.
 */
export function BottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: BottomSheetProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, shadows } = theme;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
      >
        <Pressable
          style={styles.backdropTap}
          onPress={onClose}
          accessibilityLabel="Dismiss bottom sheet"
        />

        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            shadows.lg,
            {
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xxl,
              borderTopRightRadius: radius.xxl,
              borderColor: colors.border,
              borderTopWidth: 1,
              paddingHorizontal: spacing.xl,
              paddingBottom: spacing.xxl,
              paddingTop: spacing.sm,
            },
          ]}
        >
          <View style={styles.handleRow}>
            <View
              style={[
                styles.handle,
                { backgroundColor: colors.borderStrong, borderRadius: radius.pill },
              ]}
            />
          </View>

          {title ? (
            <View style={[styles.header, { marginBottom: spacing.md }]}>
              <View style={{ flex: 1, gap: spacing.xxs }}>
                <AppText variant="h2">{title}</AppText>
                {subtitle ? (
                  <AppText variant="caption" color="textSecondary">
                    {subtitle}
                  </AppText>
                ) : null}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close sheet"
                hitSlop={10}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
                ]}
              >
                <AppText variant="label" color="textSecondary">
                  ✕
                </AppText>
              </Pressable>
            </View>
          ) : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.sm }}
          >
            {children}
          </ScrollView>

          {footer ? (
            <View
              style={[
                styles.footer,
                {
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  paddingTop: spacing.md,
                  marginTop: spacing.sm,
                  gap: spacing.sm,
                },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    maxHeight: '85%',
    width: '100%',
  },
  handleRow: {
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 4,
  },
  handle: {
    width: 40,
    height: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
});
