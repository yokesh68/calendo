import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  HeaderBar,
  Input,
} from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTheme } from '../../hooks/useTheme';
import type { WeekendPolicy } from '../../types/auth';
import { validateDisplayName } from '../../utils/validators';

export interface ProfileScreenContentProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenAdmin?: () => void;
  onReplayOnboarding: () => Promise<void>;
}

const WEEKEND_POLICIES: { value: WeekendPolicy; label: string }[] = [
  { value: 'sat_sun', label: 'Sat & Sun' },
  { value: 'second_fourth_sat_sun', label: '2nd/4th Sat' },
  { value: 'sun_only', label: 'Sun Only' },
];

export function ProfileScreenContent({
  onOpenLogin,
  onOpenRegister,
  onOpenAdmin,
  onReplayOnboarding,
}: ProfileScreenContentProps) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { resetOnboarding } = useOnboarding();
  const {
    profile,
    session,
    isGuest,
    isAuthenticated,
    cloudSyncConfigured,
    cloudSyncNotice,
    updateProfile,
    setSyncEnabled,
    logout,
  } = useAuth();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [district, setDistrict] = useState(profile.district);
  const [clInput, setClInput] = useState(String(profile.annualClQuota));
  const [rlInput, setRlInput] = useState(String(profile.annualRlQuota));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setDistrict(profile.district);
    setClInput(String(profile.annualClQuota));
    setRlInput(String(profile.annualRlQuota));
  }, [profile]);

  const handleSaveProfile = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    const nameErr = validateDisplayName(displayName);
    if (nameErr) {
      setErrorMessage(nameErr);
      return;
    }
    const parsedCl = Math.max(0, Number.parseInt(clInput, 10) || 0);
    const parsedRl = Math.max(0, Number.parseInt(rlInput, 10) || 0);

    await updateProfile({
      displayName: displayName.trim(),
      district: district.trim() || 'Chennai',
      annualClQuota: parsedCl,
      annualRlQuota: parsedRl,
    });
    setStatusMessage('Profile preferences saved locally.');
  };

  const handleToggleSync = async (nextValue: boolean) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (nextValue && isGuest) {
      onOpenLogin();
      return;
    }
    const res = await setSyncEnabled(nextValue);
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Unable to update sync preference.');
      return;
    }
    setStatusMessage(res.message ?? 'Sync preference updated.');
  };

  const handleConfirmLogout = async () => {
    setLogoutConfirmOpen(false);
    const res = await logout();
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Failed to sign out.');
      return;
    }
    setStatusMessage(res.message ?? 'Signed out. Continuing in Guest Mode.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HeaderBar
        title="Profile"
        subtitle={isGuest ? 'Guest Mode Active' : session.email ?? 'Signed In'}
        rightSlot={
          <Button
            title={isDark ? 'Light' : 'Dark'}
            variant="outline"
            size="sm"
            onPress={toggleTheme}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.screenPadding, gap: theme.spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        {statusMessage ? (
          <Card variant="outlined" style={{ borderColor: theme.colors.success, backgroundColor: theme.colors.successSoft }}>
            <AppText variant="body" color="success">
              {statusMessage}
            </AppText>
          </Card>
        ) : null}

        {errorMessage ? (
          <Card variant="outlined" style={{ borderColor: theme.colors.error, backgroundColor: theme.colors.errorSoft }}>
            <AppText variant="body" color="error">
              {errorMessage}
            </AppText>
          </Card>
        ) : null}

        {/* Account & Session Status Card */}
        <Card variant="accent" accentColor={isGuest ? theme.colors.secondary : theme.colors.success} style={{ gap: theme.spacing.md }}>
          <View style={styles.spaceBetween}>
            <View style={{ flex: 1, gap: theme.spacing.xxs }}>
              <AppText variant="h3">{profile.displayName}</AppText>
              <AppText variant="caption" color="textSecondary">
                {isGuest
                  ? 'Browsing in Guest Mode — no login required for holidays.'
                  : `Signed in as ${session.email ?? profile.id}`}
              </AppText>
            </View>
            <Badge
              label={isGuest ? 'Guest Mode' : 'Authenticated'}
              tone={isGuest ? 'secondary' : 'success'}
            />
          </View>

          {isGuest ? (
            <View style={[styles.rowWrap, { gap: theme.spacing.sm }]}>
              <Button title="Sign In (Optional)" variant="primary" size="sm" onPress={onOpenLogin} />
              <Button title="Create Account" variant="outline" size="sm" onPress={onOpenRegister} />
            </View>
          ) : (
            <Button
              title="Log Out"
              variant="danger"
              size="sm"
              onPress={() => setLogoutConfirmOpen(true)}
            />
          )}
        </Card>

        {/* Optional Cloud Synchronization Card */}
        <Card variant="elevated" style={{ gap: theme.spacing.sm }}>
          <View style={styles.spaceBetween}>
            <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
              <AppText variant="h3">Account Synchronization (Optional)</AppText>
              <AppText variant="caption" color="textSecondary">
                Keep personal events, tasks, and leave plans backed up across devices. Government
                holiday browsing works completely without sync.
              </AppText>
            </View>
            <Switch
              accessibilityLabel="Toggle optional account synchronization"
              value={isAuthenticated && profile.syncEnabled}
              onValueChange={(val) => void handleToggleSync(val)}
            />
          </View>
          {!cloudSyncConfigured && cloudSyncNotice ? (
            <AppText variant="caption" color="warning">
              {cloudSyncNotice}
            </AppText>
          ) : null}
        </Card>

        {/* Editable Local Profile & Region Settings */}
        <Card variant="outlined" style={{ gap: theme.spacing.md }}>
          <AppText variant="h3">Personal & Regional Preferences</AppText>
          <Input
            label="Display Name"
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Your name"
          />
          <Input
            label="Tamil Nadu District"
            value={district}
            onChangeText={setDistrict}
            placeholder="Chennai, Madurai, Coimbatore..."
          />
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            <View style={{ flex: 1 }}>
              <Input
                label="Casual Leave (CL)"
                value={clInput}
                onChangeText={setClInput}
                keyboardType="number-pad"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="Restricted (RL)"
                value={rlInput}
                onChangeText={setRlInput}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={{ gap: theme.spacing.xs }}>
            <AppText variant="label">Weekend Policy</AppText>
            <View style={[styles.rowWrap, { gap: theme.spacing.xs }]}>
              {WEEKEND_POLICIES.map((policy) => (
                <Chip
                  key={policy.value}
                  label={policy.label}
                  selected={profile.weekendPolicy === policy.value}
                  onPress={() => void updateProfile({ weekendPolicy: policy.value })}
                />
              ))}
            </View>
          </View>

          <Button title="Save Preferences" variant="primary" fullWidth onPress={() => void handleSaveProfile()} />
        </Card>

        {onOpenAdmin ? (
          <Button
            title="Holiday Administration (Authorized Admins)"
            variant="outline"
            onPress={onOpenAdmin}
          />
        ) : null}

        <Button
          title="Replay Onboarding"
          variant="ghost"
          onPress={() =>
            void (async () => {
              await resetOnboarding();
              await onReplayOnboarding();
            })()
          }
        />
      </ScrollView>

      <ConfirmDialog
        visible={logoutConfirmOpen}
        title="Log Out of Cloud Sync?"
        message="You will return to Guest Mode. Your local preferences and offline holiday browsing remain available."
        confirmLabel="Log Out"
        destructive
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
});
