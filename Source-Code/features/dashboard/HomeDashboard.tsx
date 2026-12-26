import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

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
import { BRAND } from '../../constants/brand';
import { useDashboardData } from '../../hooks/useDashboardData';
import { useTheme } from '../../hooks/useTheme';
import { formatCountdownLabel } from '../../services/dashboard/dashboardService';
import type { TaskPriority } from '../../types/calendar';

export interface HomeDashboardProps {
  onNavigateTab: (route: '/(tabs)/holidays' | '/(tabs)/calendar' | '/(tabs)/plans' | '/(tabs)/profile') => void;
  onOpenHoliday?: (holidayId: string) => void;
  referenceDate?: Date;
}

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export function HomeDashboard({ onNavigateTab, onOpenHoliday, referenceDate }: HomeDashboardProps) {
  const { theme, isDark, toggleTheme } = useTheme();
  const { colors, radius, spacing } = theme;
  const {
    snapshot,
    loading,
    error,
    refresh,
    retry,
    addQuickEvent,
    addQuickTask,
    toggleTask,
  } = useDashboardData(referenceDate);

  // Quick-add Event sheet state
  const [eventSheetOpen, setEventSheetOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventErr, setEventErr] = useState<string | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);

  // Quick-add Task sheet state
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskErr, setTaskErr] = useState<string | null>(null);
  const [savingTask, setSavingTask] = useState(false);

  const openEventSheet = () => {
    setEventTitle('');
    setEventDate(snapshot?.currentIsoDate ?? '');
    setEventTime('');
    setEventLocation('');
    setEventErr(null);
    setEventSheetOpen(true);
  };

  const openTaskSheet = () => {
    setTaskTitle('');
    setTaskDueDate(snapshot?.currentIsoDate ?? '');
    setTaskPriority('medium');
    setTaskErr(null);
    setTaskSheetOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!eventTitle.trim()) {
      setEventErr('Event title is required.');
      return;
    }
    const resolvedDate = eventDate.trim() || snapshot?.currentIsoDate || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(resolvedDate)) {
      setEventErr('Enter date in YYYY-MM-DD format.');
      return;
    }
    setSavingEvent(true);
    setEventErr(null);
    try {
      await addQuickEvent({
        title: eventTitle,
        startDate: resolvedDate,
        startTime: eventTime.trim() || null,
        location: eventLocation.trim() || null,
        isAllDay: !eventTime.trim(),
      });
      setEventSheetOpen(false);
    } catch (err) {
      setEventErr(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleSaveTask = async () => {
    if (!taskTitle.trim()) {
      setTaskErr('Task title is required.');
      return;
    }
    const resolvedDue = taskDueDate.trim() || null;
    if (resolvedDue && !/^\d{4}-\d{2}-\d{2}$/.test(resolvedDue)) {
      setTaskErr('Enter due date in YYYY-MM-DD format.');
      return;
    }
    setSavingTask(true);
    setTaskErr(null);
    try {
      await addQuickTask({
        title: taskTitle,
        dueDate: resolvedDue,
        priority: taskPriority,
      });
      setTaskSheetOpen(false);
    } catch (err) {
      setTaskErr(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSavingTask(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title={BRAND.name}
        subtitle={BRAND.taglineEn}
        rightSlot={
          <Button
            title={isDark ? 'Light' : 'Dark'}
            variant="outline"
            size="sm"
            onPress={toggleTheme}
          />
        }
      />

      {loading && !snapshot ? (
        <LoadingState label="Loading Calendo dashboard..." />
      ) : error && !snapshot ? (
        <View style={{ padding: spacing.screenPadding }}>
          <ErrorState
            title="Unable to Load Dashboard"
            description={error}
            actionLabel="Retry"
            onAction={retry}
          />
        </View>
      ) : snapshot ? (
        <ScrollView
          contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.lg, paddingBottom: spacing.xxxl }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
            />
          }
        >
          {/* 1. Greeting, Current Date & Selected State */}
          <View style={[styles.greetingBlock, { gap: spacing.xs }]}>
            <AppText variant="h1">{snapshot.greeting}</AppText>
            <View style={[styles.metaRow, { gap: spacing.sm }]}>
              <AppText variant="body" color="textSecondary">
                {snapshot.currentDateFormatted}
              </AppText>
              <Badge
                label={`${snapshot.selectedState.nameEn} (${snapshot.selectedState.code}) · ${snapshot.district}`}
                tone="primary"
                dotColor={colors.primary}
              />
            </View>
          </View>

          {/* 2. Next Upcoming Holiday + Holiday Countdown */}
          {snapshot.nextUpcomingHoliday ? (
            <Card
              variant="accent"
              accentColor={
                snapshot.nextUpcomingHoliday.holiday.isGazetted
                  ? colors.gazetted
                  : colors.publicHoliday
              }
              onPress={() =>
                onOpenHoliday
                  ? onOpenHoliday(snapshot.nextUpcomingHoliday!.holiday.id)
                  : onNavigateTab('/(tabs)/holidays')
              }
              style={{ gap: spacing.sm }}
            >
              <View style={styles.spaceBetween}>
                <AppText variant="overline" color="primary">
                  NEXT UPCOMING HOLIDAY
                </AppText>
                <Badge
                  label={formatCountdownLabel(snapshot.nextUpcomingHoliday.daysRemaining)}
                  tone={snapshot.nextUpcomingHoliday.daysRemaining <= 3 ? 'warning' : 'success'}
                />
              </View>
              <AppText variant="h2">{snapshot.nextUpcomingHoliday.holiday.titleEn}</AppText>
              <AppText variant="bodyStrong" color="primary">
                {snapshot.nextUpcomingHoliday.holiday.titleTa}
              </AppText>
              <View style={[styles.metaRow, { gap: spacing.sm }]}>
                <Badge label={snapshot.nextUpcomingHoliday.holiday.holidayDate} tone="neutral" />
                <Badge
                  label={snapshot.nextUpcomingHoliday.holiday.category.toUpperCase()}
                  tone={snapshot.nextUpcomingHoliday.holiday.isGazetted ? 'primary' : 'success'}
                />
              </View>
            </Card>
          ) : (
            <EmptyState
              title="No Upcoming Holidays Found"
              description="No holidays remain in the current seeded date range."
            />
          )}

          {/* 3. Real-Data KPI Summary Grid */}
          <View style={[styles.kpiGrid, { gap: spacing.sm }]}>
            <Card variant="elevated" style={styles.kpiCard}>
              <AppText variant="caption" color="textMuted">
                Total Yearly Holidays
              </AppText>
              <AppText variant="display" color="primary" testID="stat-yearly-holidays">
                {snapshot.totalYearlyHolidays}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {snapshot.monthlyOverview.year} ({snapshot.selectedState.code})
              </AppText>
            </Card>

            <Card variant="elevated" style={styles.kpiCard}>
              <AppText variant="caption" color="textMuted">
                Today&apos;s Events
              </AppText>
              <AppText variant="display" color="text" testID="stat-today-events">
                {snapshot.todayEvents.length}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {snapshot.currentIsoDate}
              </AppText>
            </Card>

            <Card variant="elevated" style={styles.kpiCard}>
              <AppText variant="caption" color="textMuted">
                Pending Tasks
              </AppText>
              <AppText variant="display" color="warning" testID="stat-pending-tasks">
                {snapshot.pendingTasksCount}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                To complete
              </AppText>
            </Card>

            <Card variant="elevated" style={styles.kpiCard}>
              <AppText variant="caption" color="textMuted">
                Completed Tasks
              </AppText>
              <AppText variant="display" color="success" testID="stat-completed-tasks">
                {snapshot.completedTasksCount}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                Done so far
              </AppText>
            </Card>
          </View>

          {/* 4. Quick Action Buttons */}
          <View style={{ gap: spacing.sm }}>
            <AppText variant="h3">Quick Actions</AppText>
            <View style={[styles.quickActionsRow, { gap: spacing.sm }]}>
              <Button
                title="+ Add Event"
                variant="primary"
                size="sm"
                onPress={openEventSheet}
                style={{ flexGrow: 1 }}
              />
              <Button
                title="+ Add Task"
                variant="secondary"
                size="sm"
                onPress={openTaskSheet}
                style={{ flexGrow: 1 }}
              />
              <Button
                title="Holidays"
                variant="outline"
                size="sm"
                onPress={() => onNavigateTab('/(tabs)/holidays')}
              />
              <Button
                title="Calendar"
                variant="outline"
                size="sm"
                onPress={() => onNavigateTab('/(tabs)/calendar')}
              />
            </View>
          </View>

          {/* 5. Task Progress */}
          <Card variant="outlined" style={{ gap: spacing.md }}>
            <View style={styles.spaceBetween}>
              <View>
                <AppText variant="h3">Task Progress</AppText>
                <AppText variant="caption" color="textSecondary">
                  {snapshot.completedTasksCount} of {snapshot.totalTasksCount} completed
                </AppText>
              </View>
              <Badge
                label={`${snapshot.taskCompletionPercent}%`}
                tone={snapshot.taskCompletionPercent === 100 && snapshot.totalTasksCount > 0 ? 'success' : 'primary'}
              />
            </View>

            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${snapshot.taskCompletionPercent}%`,
                    backgroundColor: colors.success,
                    borderRadius: radius.pill,
                  },
                ]}
              />
            </View>

            {snapshot.totalTasksCount === 0 ? (
              <EmptyState
                title="No Tasks Yet"
                description="Add a personal or holiday-prep task to track your progress."
                actionLabel="+ Add Task"
                onAction={openTaskSheet}
              />
            ) : (
              <View style={{ gap: spacing.xs }}>
                {[...snapshot.pendingTasks, ...snapshot.completedTasks].slice(0, 5).map((task) => (
                  <Pressable
                    key={task.id}
                    onPress={() => void toggleTask(task.id, !task.isCompleted)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: task.isCompleted }}
                    style={[
                      styles.taskRow,
                      {
                        borderColor: colors.border,
                        borderRadius: radius.md,
                        padding: spacing.sm,
                        gap: spacing.sm,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          borderColor: task.isCompleted ? colors.success : colors.borderStrong,
                          backgroundColor: task.isCompleted ? colors.success : 'transparent',
                          borderRadius: radius.xs,
                        },
                      ]}
                    >
                      {task.isCompleted ? (
                        <AppText variant="caption" color="textOnPrimary">
                          ✓
                        </AppText>
                      ) : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText
                        variant="bodyStrong"
                        color={task.isCompleted ? 'textMuted' : 'text'}
                        style={task.isCompleted ? styles.strikethrough : undefined}
                      >
                        {task.title}
                      </AppText>
                      {task.dueDate ? (
                        <AppText variant="caption" color="textMuted">
                          Due: {task.dueDate}
                        </AppText>
                      ) : null}
                    </View>
                    <Badge
                      label={task.priority.toUpperCase()}
                      tone={
                        task.priority === 'high'
                          ? 'warning'
                          : task.priority === 'medium'
                            ? 'primary'
                            : 'neutral'
                      }
                    />
                  </Pressable>
                ))}
              </View>
            )}
          </Card>

          {/* 6. Monthly Overview */}
          <Card variant="filled" style={{ gap: spacing.sm }}>
            <View style={styles.spaceBetween}>
              <AppText variant="h3">Monthly Overview</AppText>
              <Badge label={snapshot.monthlyOverview.monthLabel} tone="neutral" />
            </View>
            <View style={[styles.monthStatsRow, { gap: spacing.sm }]}>
              <View style={styles.monthStatCell}>
                <AppText variant="h2" color="primary">
                  {snapshot.monthlyOverview.holidaysCount}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  Holidays
                </AppText>
              </View>
              <View style={styles.monthStatCell}>
                <AppText variant="h2" color="text">
                  {snapshot.monthlyOverview.eventsCount}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  Events
                </AppText>
              </View>
              <View style={styles.monthStatCell}>
                <AppText variant="h2" color="warning">
                  {snapshot.monthlyOverview.tasksCount}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  Tasks Due
                </AppText>
              </View>
              <View style={styles.monthStatCell}>
                <AppText variant="h2" color="success">
                  {snapshot.monthlyOverview.offDaysEstimate}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  Est. Off Days
                </AppText>
              </View>
            </View>
            <AppText variant="caption" color="textMuted">
              Estimated working days this month: {snapshot.monthlyOverview.workingDaysEstimate} of{' '}
              {snapshot.monthlyOverview.totalDays} days.
            </AppText>
          </Card>

          {/* 7. Today's Personal Events & Upcoming Event Cards */}
          <View style={{ gap: spacing.sm }}>
            <View style={styles.spaceBetween}>
              <AppText variant="h3">Today&apos;s & Upcoming Events</AppText>
              <Button title="+ Add" variant="ghost" size="sm" onPress={openEventSheet} />
            </View>
            {snapshot.upcomingEvents.length === 0 ? (
              <EmptyState
                title="No Upcoming Personal Events"
                description="Schedule appointments, family plans, or holiday travel dates."
                actionLabel="+ Add Event"
                onAction={openEventSheet}
              />
            ) : (
              snapshot.upcomingEvents.map((evt) => (
                <Card
                  key={evt.id}
                  variant="accent"
                  accentColor={evt.colorHex}
                  style={{ gap: spacing.xxs }}
                >
                  <View style={styles.spaceBetween}>
                    <AppText variant="bodyStrong">{evt.title}</AppText>
                    <Badge
                      label={evt.startDate === snapshot.currentIsoDate ? 'Today' : evt.startDate}
                      tone={evt.startDate === snapshot.currentIsoDate ? 'primary' : 'neutral'}
                    />
                  </View>
                  <AppText variant="caption" color="textSecondary">
                    {evt.isAllDay ? 'All Day' : evt.startTime ?? 'Scheduled'}
                    {evt.location ? ` · ${evt.location}` : ''}
                  </AppText>
                </Card>
              ))
            )}
          </View>

          {/* 8. Upcoming Holiday List */}
          <View style={{ gap: spacing.sm }}>
            <View style={styles.spaceBetween}>
              <AppText variant="h3">Upcoming Holiday List</AppText>
              <Button
                title="See All"
                variant="ghost"
                size="sm"
                onPress={() => onNavigateTab('/(tabs)/holidays')}
              />
            </View>
            {snapshot.upcomingHolidays.slice(0, 5).map(({ holiday, daysRemaining }) => (
              <Card
                key={holiday.id}
                variant="outlined"
                onPress={() =>
                  onOpenHoliday ? onOpenHoliday(holiday.id) : onNavigateTab('/(tabs)/holidays')
                }
                style={{ gap: spacing.xxs }}
              >
                <View style={styles.spaceBetween}>
                  <View style={{ flex: 1, paddingRight: spacing.sm }}>
                    <AppText variant="bodyStrong">{holiday.titleEn}</AppText>
                    <AppText variant="caption" color="primary">
                      {holiday.titleTa}
                    </AppText>
                  </View>
                  <Badge
                    label={formatCountdownLabel(daysRemaining)}
                    tone={daysRemaining <= 7 ? 'warning' : 'secondary'}
                  />
                </View>
                <AppText variant="caption" color="textMuted">
                  {holiday.holidayDate} · {holiday.category.toUpperCase()}
                </AppText>
              </Card>
            ))}
          </View>

          {/* 9. Personalization Recommendations */}
          <View style={{ gap: spacing.sm }}>
            <AppText variant="h3">Recommended for You</AppText>
            {snapshot.recommendations.map((rec) => (
              <Card
                key={rec.id}
                variant="accent"
                accentColor={
                  rec.tone === 'success'
                    ? colors.success
                    : rec.tone === 'warning'
                      ? colors.warning
                      : colors.primary
                }
                style={{ gap: spacing.xs }}
              >
                <AppText variant="bodyStrong">{rec.title}</AppText>
                <AppText variant="body" color="textSecondary">
                  {rec.description}
                </AppText>
                {rec.actionRoute && rec.actionLabel ? (
                  <Button
                    title={rec.actionLabel}
                    variant="ghost"
                    size="sm"
                    onPress={() => onNavigateTab(rec.actionRoute!)}
                  />
                ) : null}
              </Card>
            ))}
          </View>
        </ScrollView>
      ) : null}

      {/* Quick-Add Event Bottom Sheet */}
      <BottomSheet
        visible={eventSheetOpen}
        title="Add Personal Event"
        subtitle="Saved offline in SQLite"
        onClose={() => setEventSheetOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setEventSheetOpen(false)} />
            <Button
              title="Save Event"
              variant="primary"
              size="sm"
              loading={savingEvent}
              onPress={() => void handleSaveEvent()}
            />
          </>
        }
      >
        {eventErr ? (
          <AppText variant="caption" color="error">
            {eventErr}
          </AppText>
        ) : null}
        <Input
          label="Event Title"
          value={eventTitle}
          onChangeText={setEventTitle}
          placeholder="Family Pongal Gathering"
        />
        <Input
          label="Date (YYYY-MM-DD)"
          value={eventDate}
          onChangeText={setEventDate}
          placeholder="2026-12-26"
        />
        <Input
          label="Time (Optional)"
          value={eventTime}
          onChangeText={setEventTime}
          placeholder="10:30"
        />
        <Input
          label="Location (Optional)"
          value={eventLocation}
          onChangeText={setEventLocation}
          placeholder="Chennai"
        />
      </BottomSheet>

      {/* Quick-Add Task Bottom Sheet */}
      <BottomSheet
        visible={taskSheetOpen}
        title="Add Task"
        subtitle="Saved offline in SQLite"
        onClose={() => setTaskSheetOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setTaskSheetOpen(false)} />
            <Button
              title="Save Task"
              variant="primary"
              size="sm"
              loading={savingTask}
              onPress={() => void handleSaveTask()}
            />
          </>
        }
      >
        {taskErr ? (
          <AppText variant="caption" color="error">
            {taskErr}
          </AppText>
        ) : null}
        <Input
          label="Task Title"
          value={taskTitle}
          onChangeText={setTaskTitle}
          placeholder="Book Pongal train tickets"
        />
        <Input
          label="Due Date (YYYY-MM-DD)"
          value={taskDueDate}
          onChangeText={setTaskDueDate}
          placeholder="2026-12-26"
        />
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Priority</AppText>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {PRIORITIES.map((p) => (
              <Chip
                key={p}
                label={p.toUpperCase()}
                selected={taskPriority === p}
                onPress={() => setTaskPriority(p)}
              />
            ))}
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  greetingBlock: {
    paddingTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  kpiCard: {
    width: '48.5%',
    gap: 2,
  },
  quickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  progressTrack: {
    height: 8,
    width: '100%',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  monthStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  monthStatCell: {
    flex: 1,
    alignItems: 'center',
  },
});
