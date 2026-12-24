import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ModalProps,
} from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { Button } from './Button';

export interface AppModalProps extends Omit<ModalProps, 'transparent' | 'animationType'> {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  dismissOnBackdropPress?: boolean;
  children: React.ReactNode;
}

/** Centered accessible modal dialog with header, scrollable body, and footer actions. */
export function AppModal({
  visible,
  title,
  subtitle,
  onClose,
  footer,
  dismissOnBackdropPress = true,
  children,
  ...rest
}: AppModalProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, shadows } = theme;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      {...rest}
    >
      <View style={[styles.backdrop, { backgroundColor: colors.overlay, padding: spacing.lg }]}>
        {dismissOnBackdropPress ? (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Close modal backdrop"
          />
        ) : null}

        <View
          accessibilityViewIsModal
          style={[
            styles.dialog,
            shadows.lg,
            {
              backgroundColor: colors.surface,
              borderRadius: radius.xl,
              borderColor: colors.border,
              borderWidth: 1,
              padding: spacing.xl,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1, gap: spacing.xxs }}>
              <AppText variant="h2">{title}</AppText>
              {subtitle ? (
                <AppText variant="body" color="textSecondary">
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
              hitSlop={10}
              style={[
                styles.closeButton,
                { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
              ]}
            >
              <AppText variant="label" color="textSecondary">
                ✕
              </AppText>
            </Pressable>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={{ gap: spacing.md }}
            showsVerticalScrollIndicator={false}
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
                  gap: spacing.sm,
                },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AppModal
      visible={visible}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button title={cancelLabel} variant="outline" size="sm" onPress={onCancel} />
          <Button
            title={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            size="sm"
            onPress={onConfirm}
          />
        </>
      }
    >
      <AppText variant="body" color="textSecondary">
        {message}
      </AppText>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialog: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '82%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
});
