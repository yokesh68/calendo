import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';
import { Button } from './Button';

export interface StateFeedbackProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function LoadingState({ label }: { label?: string }) {
  const { theme } = useTheme();
  return (
    <View style={[styles.container, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      {label ? (
        <AppText variant="body" color="textSecondary" align="center">
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, description, actionLabel, onAction }: StateFeedbackProps) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.container,
        {
          padding: theme.spacing.xxl,
          gap: theme.spacing.sm,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.surfaceMuted,
        },
      ]}
    >
      <AppText variant="h3" align="center">
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" color="textSecondary" align="center">
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: theme.spacing.sm }}>
          <Button title={actionLabel} variant="secondary" size="sm" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ title, description, actionLabel, onAction }: StateFeedbackProps) {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.container,
        {
          padding: theme.spacing.xxl,
          gap: theme.spacing.sm,
          borderRadius: theme.radius.lg,
          backgroundColor: theme.colors.errorSoft,
          borderWidth: 1,
          borderColor: theme.colors.error,
        },
      ]}
    >
      <AppText variant="h3" color="error" align="center">
        {title}
      </AppText>
      {description ? (
        <AppText variant="body" color="textSecondary" align="center">
          {description}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: theme.spacing.sm }}>
          <Button title={actionLabel} variant="primary" size="sm" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
