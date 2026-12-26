import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  HeaderBar,
  Input,
  LoadingState,
} from '../../components';
import { getHolidayById } from '../../database/repositories/adminRepository';
import {
  createHolidayPersonalPlan,
  createHolidayReminder,
  isHolidayFavorited,
  listPlansForHoliday,
  listRemindersForHoliday,
  toggleHolidayFavorite,
  type HolidayPlanRecord,
  type HolidayReminderRecord,
} from '../../database/repositories/holidayActionsRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import {
  formatCategoryDisplay,
  getApplicableRegionLabel,
} from '../../services/holidays/holidayDirectoryService';
import {
  buildHolidayShareMessage,
  formatVerificationStatusLabel,
  getFullWeekdayName,
  OFFICIAL_DISCLAIMER_TEXT,
  subtractDaysFromIso,
} from '../../services/holidays/holidayDetailService';
import type { HolidayRecord } from '../../types/calendar';

export interface HolidayDetailViewProps {
  holidayId: string;
  onBack: () => void;
  onViewInCalendar: (isoDate: string) => void;
}

const PLAN_TYPES = ['PERSONAL', 'RL', 'CL', 'EL'] as const;

const REMINDER_PRESETS = [
  { leadDays: 0, label: 'Morning of Holiday (08:00)' },
  { leadDays: 1, label: '1 Day Before (08:00)' },
  { leadDays: 3, label: '3 Days Before (08:00)' },
  { leadDays: 7, label: '1 Week Before (08:00)' },
];

export function HolidayDetailView({
  holidayId,
  onBack,
  onViewInCalendar,
}: HolidayDetailViewProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile } = useAuth();

  const [holiday, setHoliday] = useState<HolidayRecord | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [plans, setPlans] = useState<HolidayPlanRecord[]>([]);
  const [reminders, setReminders] = useState<HolidayReminderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Personal Plan Sheet State
  const [planSheetOpen, setPlanSheetOpen] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const [planType, setPlanType] = useState<(typeof PLAN_TYPES)[number]>('PERSONAL');
  const [planNotes, setPlanNotes] = useState('');
  const [planErr, setPlanErr] = useState<string | null>(null);

  // Reminder Sheet State
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);
  const [selectedLeadDays, setSelectedLeadDays] = useState(1);

  const loadDetails = useCallback(async () => {
    if (!db || !isReady || !holidayId) return;
    setLoading(true);
    setError(null);
    try {
      const [h, fav, planList, reminderList] = await Promise.all([
        getHolidayById(db, holidayId),
        isHolidayFavorited(db, profile.id, holidayId),
        listPlansForHoliday(db, profile.id, holidayId),
        listRemindersForHoliday(db, profile.id, holidayId),
      ]);
      if (!h) {
        setError('Holiday record was not found in the local directory.');
      } else {
        setHoliday(h);
        setIsFavorite(fav);
        setPlans(planList);
        setReminders(reminderList);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load holiday details.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, holidayId, profile.id]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void loadDetails();
    }
  }, [db, isReady, dbError, loadDetails]);

  const handleToggleFavorite = async () => {
    if (!db || !holiday) return;
    const nextFav = await toggleHolidayFavorite(db, profile.id, holiday.id);
    setIsFavorite(nextFav);
    setActionMessage(nextFav ? 'Added to Favorites.' : 'Removed from Favorites.');
  };

  const handleOpenPlanSheet = () => {
    if (!holiday) return;
    setPlanTitle(`${holiday.titleEn} Plan`);
    setPlanType(holiday.isRestricted ? 'RL' : 'PERSONAL');
    setPlanNotes('');
    setPlanErr(null);
    setPlanSheetOpen(true);
  };

  const handleSavePlan = async () => {
    if (!db || !holiday) return;
    if (!planTitle.trim()) {
      setPlanErr('Plan title is required.');
      return;
    }
    await createHolidayPersonalPlan(db, {
      userId: profile.id,
      anchorHolidayId: holiday.id,
      title: planTitle,
      leaveType: planType,
      startDate: holiday.holidayDate,
      endDate: holiday.holidayDate,
      notes: planNotes || null,
    });
    setPlanSheetOpen(false);
    setActionMessage('Personal plan saved locally.');
    await loadDetails();
  };

  const handleSaveReminder = async () => {
    if (!db || !holiday) return;
    const preset = REMINDER_PRESETS.find((p) => p.leadDays === selectedLeadDays) ?? REMINDER_PRESETS[1]!;
    const remindDate = subtractDaysFromIso(holiday.holidayDate, preset.leadDays);
    await createHolidayReminder(db, {
      userId: profile.id,
      holidayId: holiday.id,
      leadDays: preset.leadDays,
      remindDate,
      remindTime: '08:00',
      label: `${holiday.titleEn} — ${preset.label}`,
    });
    setReminderSheetOpen(false);
    setActionMessage(`Reminder scheduled for ${remindDate} at 08:00.`);
    await loadDetails();
  };

  const handleShare = async () => {
    if (!holiday) return;
    try {
      await Share.share({
        title: holiday.titleEn,
        message: buildHolidayShareMessage(holiday),
      });
    } catch {
      setActionMessage('Share dialog dismissed.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Holiday Details"
        subtitle={holiday ? holiday.holidayDate : 'Information'}
        showBack
        onBackPress={onBack}
      />

      {loading ? (
        <LoadingState label="Loading holiday details..." />
      ) : error || !holiday ? (
        <View style={{ padding: spacing.screenPadding }}>
          <ErrorState
            title="Holiday Unavailable"
            description={error ?? 'Holiday not found.'}
            actionLabel="Retry"
            onAction={() => {
              if (dbError) retryDb();
              else void loadDetails();
            }}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.lg, paddingBottom: spacing.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {actionMessage ? (
            <Card variant="outlined" style={{ borderColor: colors.success, backgroundColor: colors.successSoft }}>
              <AppText variant="body" color="success">
                {actionMessage}
              </AppText>
            </Card>
          ) : null}

          {/* Hero Holiday Card */}
          <Card
            variant="accent"
            accentColor={
              holiday.verificationStatus === 'unverified'
                ? colors.textMuted
                : holiday.category === 'national'
                  ? colors.gazetted
                  : colors.publicHoliday
            }
            style={{ gap: spacing.sm }}
          >
            <View style={styles.chipWrap}>
              <Badge
                label={formatVerificationStatusLabel(holiday.verificationStatus)}
                tone={
                  holiday.verificationStatus === 'verified'
                    ? 'success'
                    : holiday.verificationStatus === 'provisional'
                      ? 'warning'
                      : 'neutral'
                }
              />
              <Badge label={formatCategoryDisplay(holiday.category)} tone="primary" />
            </View>

            <AppText variant="h1">{holiday.titleEn}</AppText>
            <AppText variant="h3" color="primary">
              {holiday.titleTa}
            </AppText>

            <View style={styles.metaGrid}>
              <View style={styles.metaBox}>
                <AppText variant="caption" color="textMuted">
                  Date
                </AppText>
                <AppText variant="bodyStrong">{holiday.holidayDate}</AppText>
              </View>
              <View style={styles.metaBox}>
                <AppText variant="caption" color="textMuted">
                  Day
                </AppText>
                <AppText variant="bodyStrong">{getFullWeekdayName(holiday.holidayDate)}</AppText>
              </View>
              <View style={styles.metaBox}>
                <AppText variant="caption" color="textMuted">
                  Applicable State / Region
                </AppText>
                <AppText variant="bodyStrong">{getApplicableRegionLabel(holiday)}</AppText>
              </View>
              <View style={styles.metaBox}>
                <AppText variant="caption" color="textMuted">
                  Last Updated
                </AppText>
                <AppText variant="bodyStrong">{holiday.updatedAt.slice(0, 10)}</AppText>
              </View>
            </View>
          </Card>

          {/* Description */}
          <Card variant="outlined" style={{ gap: spacing.xs }}>
            <AppText variant="h3">Description</AppText>
            <AppText variant="body" color="text">
              {holiday.descriptionEn}
            </AppText>
            <AppText variant="body" color="textSecondary">
              {holiday.descriptionTa}
            </AppText>
          </Card>

          {/* Action Buttons */}
          <Card variant="elevated" style={{ gap: spacing.sm }}>
            <AppText variant="h3">Actions</AppText>
            <View style={styles.actionsWrap}>
              <Button
                title={isFavorite ? 'Saved in Favorites' : 'Add to Favorites'}
                variant={isFavorite ? 'success' : 'primary'}
                size="sm"
                onPress={() => void handleToggleFavorite()}
              />
              <Button
                title="Create Personal Plan"
                variant="secondary"
                size="sm"
                onPress={handleOpenPlanSheet}
              />
              <Button
                title="Add Reminder"
                variant="outline"
                size="sm"
                onPress={() => setReminderSheetOpen(true)}
              />
              <Button
                title="Share Information"
                variant="outline"
                size="sm"
                onPress={() => void handleShare()}
              />
              <Button
                title="View in Calendar"
                variant="outline"
                size="sm"
                onPress={() => onViewInCalendar(holiday.holidayDate)}
              />
            </View>
          </Card>

          {/* Linked Personal Plans */}
          <View style={{ gap: spacing.xs }}>
            <AppText variant="h3">Personal Plans ({plans.length})</AppText>
            {plans.length === 0 ? (
              <EmptyState
                title="No Personal Plans Linked"
                description="Use Create Personal Plan above to note leave or travel plans for this holiday."
              />
            ) : (
              plans.map((p) => (
                <Card key={p.id} variant="outlined" style={{ gap: spacing.xxs }}>
                  <View style={styles.spaceBetween}>
                    <AppText variant="bodyStrong">{p.title}</AppText>
                    <Badge label={p.leaveType} tone="secondary" />
                  </View>
                  {p.notes ? (
                    <AppText variant="caption" color="textSecondary">
                      {p.notes}
                    </AppText>
                  ) : null}
                </Card>
              ))
            )}
          </View>

          {/* Scheduled Reminders */}
          <View style={{ gap: spacing.xs }}>
            <AppText variant="h3">Reminders ({reminders.length})</AppText>
            {reminders.length === 0 ? (
              <EmptyState
                title="No Reminders Set"
                description="Tap Add Reminder to schedule an advance alert for this holiday."
              />
            ) : (
              reminders.map((r) => (
                <Card key={r.id} variant="outlined" style={{ gap: spacing.xxs }}>
                  <AppText variant="bodyStrong">{r.label}</AppText>
                  <AppText variant="caption" color="textSecondary">
                    Scheduled: {r.remindDate} at {r.remindTime}
                  </AppText>
                </Card>
              ))
            )}
          </View>

          {/* Official Source Metadata */}
          <Card variant="filled" style={{ gap: spacing.xs }}>
            <AppText variant="label" color="primary">
              OFFICIAL SOURCE & VERIFICATION
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Source Organization: {holiday.sourceOrganization ?? 'Not officially notified'}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Notification Reference: {holiday.goReference ?? 'N/A'}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Publication Date: {holiday.publicationDate ?? 'N/A'}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Verification Status: {formatVerificationStatusLabel(holiday.verificationStatus)}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Official Source URL: {holiday.officialNotificationUrl ?? 'None'}
            </AppText>
            {holiday.officialNotificationUrl ? (
              <View style={{ marginTop: spacing.xs }}>
                <Button
                  title="Open Official Notification Portal"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    if (holiday.officialNotificationUrl) {
                      void Linking.openURL(holiday.officialNotificationUrl);
                    }
                  }}
                />
              </View>
            ) : null}
          </Card>

          {/* Independent Non-Government Disclaimer */}
          <Card
            variant="outlined"
            style={{ borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted }}
            testID="official-disclaimer-card"
          >
            <AppText variant="caption" color="textSecondary">
              {OFFICIAL_DISCLAIMER_TEXT}
            </AppText>
          </Card>
        </ScrollView>
      )}

      {/* Create Personal Plan Sheet */}
      <BottomSheet
        visible={planSheetOpen}
        title="Create Personal Plan"
        subtitle={holiday ? `${holiday.titleEn} (${holiday.holidayDate})` : ''}
        onClose={() => setPlanSheetOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setPlanSheetOpen(false)} />
            <Button title="Save Plan" variant="primary" size="sm" onPress={() => void handleSavePlan()} />
          </>
        }
      >
        {planErr ? (
          <AppText variant="caption" color="error">
            {planErr}
          </AppText>
        ) : null}
        <Input label="Plan Title" value={planTitle} onChangeText={setPlanTitle} />
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Plan Type</AppText>
          <View style={styles.chipWrap}>
            {PLAN_TYPES.map((pt) => (
              <Chip key={pt} label={pt} selected={planType === pt} onPress={() => setPlanType(pt)} />
            ))}
          </View>
        </View>
        <Input
          label="Notes (Optional)"
          value={planNotes}
          onChangeText={setPlanNotes}
          placeholder="Personal travel, family dinner, or leave request note"
        />
      </BottomSheet>

      {/* Add Reminder Sheet */}
      <BottomSheet
        visible={reminderSheetOpen}
        title="Add Holiday Reminder"
        subtitle={holiday ? `${holiday.titleEn} (${holiday.holidayDate})` : ''}
        onClose={() => setReminderSheetOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setReminderSheetOpen(false)} />
            <Button title="Save Reminder" variant="primary" size="sm" onPress={() => void handleSaveReminder()} />
          </>
        }
      >
        <AppText variant="body" color="textSecondary">
          Choose when Calendo should remind you ahead of this holiday:
        </AppText>
        <View style={styles.chipWrap}>
          {REMINDER_PRESETS.map((preset) => (
            <Chip
              key={preset.leadDays}
              label={preset.label}
              selected={selectedLeadDays === preset.leadDays}
              onPress={() => setSelectedLeadDays(preset.leadDays)}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 6,
  },
  metaBox: {
    width: '47%',
    gap: 2,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
