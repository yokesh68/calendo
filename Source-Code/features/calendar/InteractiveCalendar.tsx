import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  BottomSheet,
  Button,
  CalendarHeader,
  CalendarLegend,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  HeaderBar,
  Input,
  LoadingState,
  MonthGrid,
  SegmentedTabs,
} from '../../components';
import {
  createPersonalEvent,
  listEventsForYear,
} from '../../database/repositories/eventRepository';
import { getHolidaysByYear } from '../../database/repositories/holidayRepository';
import {
  createTask,
  listTasksForUser,
  toggleTaskCompleted,
} from '../../database/repositories/taskRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import {
  buildMonthGridMatrix,
  buildWeekStrip,
  buildYearOverview,
  getHolidayColorForTheme,
  groupItemsByDate,
} from '../../services/calendar/calendarEngineService';
import { formatCategoryDisplay } from '../../services/holidays/holidayDirectoryService';
import type { HolidayRecord, PersonalEventRecord, TaskPriority, TaskRecord } from '../../types/calendar';
import {
  addDaysCivil,
  formatCivilDisplayDate,
  MONTH_NAMES_EN,
  parseIsoDateParts,
  shiftYearMonth,
  toLocalCivilIsoDate,
} from '../../utils/calendarDateUtils';

export type CalendarViewMode = 'month' | 'week' | 'day' | 'year';

export interface InteractiveCalendarProps {
  initialDateIso?: string;
  todayDate?: Date;
  onOpenHoliday?: (holidayId: string) => void;
}

const VIEW_TABS: { value: CalendarViewMode; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'year', label: 'Year' },
];

const EVENT_COLORS = [
  { label: 'Cobalt', hex: '#2563EB' },
  { label: 'Emerald', hex: '#16A34A' },
  { label: 'Amber', hex: '#F59E0B' },
  { label: 'Violet', hex: '#7C3AED' },
  { label: 'Teal', hex: '#0F766E' },
  { label: 'Crimson', hex: '#DC2626' },
];

const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export function InteractiveCalendar({
  initialDateIso,
  todayDate,
  onOpenHoliday,
}: InteractiveCalendarProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const { db, isReady, error: dbError, retry: retryDb } = useDatabase();
  const { profile } = useAuth();

  const todayIso = useMemo(() => toLocalCivilIsoDate(todayDate ?? new Date()), [todayDate]);
  const initialIso =
    initialDateIso && /^\d{4}-\d{2}-\d{2}$/.test(initialDateIso) ? initialDateIso : todayIso;
  const initialParts = parseIsoDateParts(initialIso);

  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [cursor, setCursor] = useState({ year: initialParts.year, month: initialParts.month });
  const [selectedIso, setSelectedIso] = useState(initialIso);

  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [events, setEvents] = useState<PersonalEventRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Event Detail Preview sheet
  const [previewEvent, setPreviewEvent] = useState<PersonalEventRecord | null>(null);

  // Create Event sheet
  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventColorHex, setEventColorHex] = useState(EVENT_COLORS[0]!.hex);
  const [eventErr, setEventErr] = useState<string | null>(null);

  // Create Task sheet
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskErr, setTaskErr] = useState<string | null>(null);

  useEffect(() => {
    if (initialDateIso && /^\d{4}-\d{2}-\d{2}$/.test(initialDateIso)) {
      const parts = parseIsoDateParts(initialDateIso);
      setCursor({ year: parts.year, month: parts.month });
      setSelectedIso(initialDateIso);
    }
  }, [initialDateIso]);

  const loadCalendarData = useCallback(async () => {
    if (!db || !isReady) return;
    setLoading(true);
    setError(null);
    try {
      const [hRows, eRows, tRows] = await Promise.all([
        getHolidaysByYear(db, cursor.year, profile.stateCode),
        listEventsForYear(db, profile.id, cursor.year),
        listTasksForUser(db, profile.id),
      ]);
      setHolidays(hRows);
      setEvents(eRows);
      setTasks(tRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load calendar data.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, cursor.year, profile.stateCode, profile.id]);

  useEffect(() => {
    if (dbError) {
      setError(dbError);
      setLoading(false);
      return;
    }
    if (db && isReady) {
      void loadCalendarData();
    }
  }, [db, isReady, dbError, loadCalendarData]);

  const monthDays = useMemo(
    () =>
      buildMonthGridMatrix({
        year: cursor.year,
        month: cursor.month,
        todayIso,
        selectedIso,
        holidays,
        events,
        tasks,
        colors,
      }),
    [cursor.year, cursor.month, todayIso, selectedIso, holidays, events, tasks, colors],
  );

  const weekDays = useMemo(
    () =>
      buildWeekStrip({
        selectedIso,
        todayIso,
        holidays,
        events,
        tasks,
        colors,
      }),
    [selectedIso, todayIso, holidays, events, tasks, colors],
  );

  const yearMonths = useMemo(
    () =>
      buildYearOverview({
        year: cursor.year,
        holidays,
        events,
        tasks,
      }),
    [cursor.year, holidays, events, tasks],
  );

  const { holidaysByDate, eventsByDate, tasksByDate } = useMemo(
    () => groupItemsByDate({ holidays, events, tasks }),
    [holidays, events, tasks],
  );

  const selectedHolidays = holidaysByDate.get(selectedIso) ?? [];
  const selectedEvents = eventsByDate.get(selectedIso) ?? [];
  const selectedTasks = tasksByDate.get(selectedIso) ?? [];

  const handleSelectDate = (isoDate: string) => {
    setSelectedIso(isoDate);
    const parts = parseIsoDateParts(isoDate);
    if (parts.year !== cursor.year || parts.month !== cursor.month) {
      setCursor({ year: parts.year, month: parts.month });
    }
  };

  const handleJumpToday = () => {
    const parts = parseIsoDateParts(todayIso);
    setCursor({ year: parts.year, month: parts.month });
    setSelectedIso(todayIso);
  };

  const handleShiftMonth = (delta: number) => {
    setCursor((prev) => shiftYearMonth(prev.year, prev.month, delta));
  };

  const handleShiftDay = (deltaDays: number) => {
    const nextIso = addDaysCivil(selectedIso, deltaDays);
    handleSelectDate(nextIso);
  };

  const handleSaveEvent = async () => {
    if (!db) return;
    if (!eventTitle.trim()) {
      setEventErr('Event title is required.');
      return;
    }
    setEventErr(null);
    await createPersonalEvent(db, {
      userId: profile.id,
      title: eventTitle,
      startDate: selectedIso,
      startTime: eventTime.trim() || null,
      location: eventLocation.trim() || null,
      colorHex: eventColorHex,
      isAllDay: !eventTime.trim(),
    });
    setEventFormOpen(false);
    setEventTitle('');
    setEventTime('');
    setEventLocation('');
    await loadCalendarData();
  };

  const handleSaveTask = async () => {
    if (!db) return;
    if (!taskTitle.trim()) {
      setTaskErr('Task title is required.');
      return;
    }
    setTaskErr(null);
    await createTask(db, {
      userId: profile.id,
      title: taskTitle,
      dueDate: selectedIso,
      priority: taskPriority,
    });
    setTaskFormOpen(false);
    setTaskTitle('');
    await loadCalendarData();
  };

  const handleToggleTask = async (task: TaskRecord) => {
    if (!db) return;
    await toggleTaskCompleted(db, task.id, !task.isCompleted);
    await loadCalendarData();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Calendar"
        subtitle={`${profile.stateCode} · ${MONTH_NAMES_EN[cursor.month - 1]} ${cursor.year}`}
        rightSlot={
          <Button title="Today" variant="secondary" size="sm" onPress={handleJumpToday} />
        }
      />

      {loading && holidays.length === 0 ? (
        <LoadingState label="Loading interactive calendar..." />
      ) : error ? (
        <View style={{ padding: spacing.screenPadding }}>
          <ErrorState
            title="Calendar Error"
            description={error}
            actionLabel="Retry"
            onAction={() => {
              if (dbError) retryDb();
              else void loadCalendarData();
            }}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.md, paddingBottom: spacing.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {/* 4-Mode View Switcher */}
          <SegmentedTabs options={VIEW_TABS} value={viewMode} onChange={setViewMode} />

          {/* MONTHLY VIEW */}
          {viewMode === 'month' ? (
            <Card variant="elevated" padding="md" style={{ gap: spacing.sm }} testID="calendar-monthly-view">
              <CalendarHeader
                monthTitle={`${MONTH_NAMES_EN[cursor.month - 1]} ${cursor.year}`}
                onPrevMonth={() => handleShiftMonth(-1)}
                onNextMonth={() => handleShiftMonth(1)}
                onTodayPress={handleJumpToday}
              />
              <MonthGrid days={monthDays} onSelectDay={handleSelectDate} />
              <CalendarLegend />
            </Card>
          ) : null}

          {/* WEEKLY VIEW */}
          {viewMode === 'week' ? (
            <Card variant="elevated" padding="md" style={{ gap: spacing.md }} testID="calendar-weekly-view">
              <View style={styles.spaceBetween}>
                <Button title="‹ Prev Week" variant="outline" size="sm" onPress={() => handleShiftDay(-7)} />
                <AppText variant="bodyStrong">
                  {weekDays[0]?.isoDate} – {weekDays[6]?.isoDate}
                </AppText>
                <Button title="Next Week ›" variant="outline" size="sm" onPress={() => handleShiftDay(7)} />
              </View>

              <View style={styles.weekStripRow}>
                {weekDays.map((slot) => (
                  <Pressable
                    key={slot.isoDate}
                    onPress={() => handleSelectDate(slot.isoDate)}
                    accessibilityRole="button"
                    accessibilityLabel={`Week date ${slot.isoDate}`}
                    style={[
                      styles.weekSlot,
                      {
                        borderRadius: radius.md,
                        backgroundColor: slot.isSelected
                          ? colors.primary
                          : slot.isWeekend
                            ? colors.weekendTint
                            : colors.surfaceMuted,
                        borderWidth: slot.isToday && !slot.isSelected ? 1.5 : 0,
                        borderColor: colors.primary,
                      },
                    ]}
                  >
                    <AppText variant="caption" color={slot.isSelected ? 'textOnPrimary' : 'textMuted'}>
                      {slot.weekdayShort}
                    </AppText>
                    <AppText variant="h3" color={slot.isSelected ? 'textOnPrimary' : 'text'}>
                      {slot.dayNumber}
                    </AppText>
                    <View style={styles.dotRow}>
                      {slot.dotColors.slice(0, 3).map((hex, i) => (
                        <View
                          key={`${slot.isoDate}-w-${i}`}
                          style={[
                            styles.dot,
                            { backgroundColor: slot.isSelected ? colors.textOnPrimary : hex },
                          ]}
                        />
                      ))}
                      {slot.tasks.length > 0 ? (
                        <View
                          style={[
                            styles.taskDot,
                            { backgroundColor: slot.isSelected ? colors.textOnPrimary : colors.warning },
                          ]}
                        />
                      ) : null}
                    </View>
                  </Pressable>
                ))}
              </View>
              <CalendarLegend />
            </Card>
          ) : null}

          {/* DAILY VIEW HEADER */}
          {viewMode === 'day' ? (
            <Card variant="elevated" padding="md" style={{ gap: spacing.sm }} testID="calendar-daily-view">
              <View style={styles.spaceBetween}>
                <Button title="‹ Prev Day" variant="outline" size="sm" onPress={() => handleShiftDay(-1)} />
                <Button title="Today" variant="secondary" size="sm" onPress={handleJumpToday} />
                <Button title="Next Day ›" variant="outline" size="sm" onPress={() => handleShiftDay(1)} />
              </View>
              <AppText variant="h2" align="center">
                {formatCivilDisplayDate(selectedIso)}
              </AppText>
              <View style={styles.centerRow}>
                <Badge label={`${selectedHolidays.length} Holidays`} tone="primary" />
                <Badge label={`${selectedEvents.length} Events`} tone="success" />
                <Badge label={`${selectedTasks.length} Tasks`} tone="warning" />
              </View>
            </Card>
          ) : null}

          {/* YEARLY OVERVIEW */}
          {viewMode === 'year' ? (
            <View style={{ gap: spacing.md }} testID="calendar-yearly-view">
              <Card variant="elevated" padding="md">
                <View style={styles.spaceBetween}>
                  <Button
                    title={`‹ ${cursor.year - 1}`}
                    variant="outline"
                    size="sm"
                    onPress={() => setCursor((prev) => ({ ...prev, year: prev.year - 1 }))}
                  />
                  <AppText variant="h2">{cursor.year} Overview</AppText>
                  <Button
                    title={`${cursor.year + 1} ›`}
                    variant="outline"
                    size="sm"
                    onPress={() => setCursor((prev) => ({ ...prev, year: prev.year + 1 }))}
                  />
                </View>
              </Card>

              <View style={styles.yearGrid}>
                {yearMonths.map((ym) => (
                  <Card
                    key={ym.month}
                    variant={ym.month === cursor.month ? 'accent' : 'outlined'}
                    accentColor={colors.primary}
                    style={styles.yearMonthCard}
                    onPress={() => {
                      setCursor({ year: ym.year, month: ym.month });
                      setViewMode('month');
                    }}
                  >
                    <View style={styles.spaceBetween}>
                      <AppText variant="bodyStrong">{ym.shortName}</AppText>
                      <Badge label={`${ym.holidayCount}H`} tone={ym.holidayCount > 0 ? 'primary' : 'neutral'} />
                    </View>
                    <AppText variant="caption" color="textSecondary">
                      {ym.eventCount} event{ym.eventCount === 1 ? '' : 's'} · {ym.taskCount} task{ym.taskCount === 1 ? '' : 's'}
                    </AppText>
                  </Card>
                ))}
              </View>
            </View>
          ) : null}

          {/* SELECTED DAY DETAILS & AGENDA (Shown in Month, Week, and Day views) */}
          {viewMode !== 'year' ? (
            <View style={{ gap: spacing.sm }} testID="selected-day-agenda">
              <View style={styles.spaceBetween}>
                <View style={{ flex: 1 }}>
                  <AppText variant="label" color="primary">
                    SELECTED DATE
                  </AppText>
                  <AppText variant="h3">{formatCivilDisplayDate(selectedIso)}</AppText>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                  <Button
                    title="+ Event"
                    variant="primary"
                    size="sm"
                    onPress={() => {
                      setEventErr(null);
                      setEventFormOpen(true);
                    }}
                  />
                  <Button
                    title="+ Task"
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      setTaskErr(null);
                      setTaskFormOpen(true);
                    }}
                  />
                </View>
              </View>

              {/* Holidays on Selected Date */}
              {selectedHolidays.map((h) => (
                <Card
                  key={h.id}
                  variant="accent"
                  accentColor={getHolidayColorForTheme(h, colors)}
                  onPress={() => onOpenHoliday?.(h.id)}
                  style={{ gap: spacing.xxs }}
                >
                  <View style={styles.spaceBetween}>
                    <AppText variant="bodyStrong">{h.titleEn}</AppText>
                    <Badge label={formatCategoryDisplay(h.category)} tone="primary" />
                  </View>
                  <AppText variant="caption" color="primary">
                    {h.titleTa}
                  </AppText>
                </Card>
              ))}

              {/* Personal Events on Selected Date (Multi-color + Detail Preview trigger) */}
              {selectedEvents.map((evt) => (
                <Card
                  key={evt.id}
                  variant="accent"
                  accentColor={evt.colorHex}
                  onPress={() => setPreviewEvent(evt)}
                  style={{ gap: spacing.xxs }}
                >
                  <View style={styles.spaceBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[styles.swatch, { backgroundColor: evt.colorHex }]} />
                      <AppText variant="bodyStrong">{evt.title}</AppText>
                    </View>
                    <Badge label={evt.isAllDay ? 'All Day' : evt.startTime ?? 'Event'} tone="neutral" />
                  </View>
                  {evt.location ? (
                    <AppText variant="caption" color="textSecondary">
                      {evt.location}
                    </AppText>
                  ) : null}
                  <AppText variant="caption" color="primary">
                    Tap for Event Detail Preview
                  </AppText>
                </Card>
              ))}

              {/* Tasks on Selected Date */}
              {selectedTasks.map((task) => (
                <Card
                  key={task.id}
                  variant="outlined"
                  onPress={() => void handleToggleTask(task)}
                  style={{ gap: spacing.xxs }}
                >
                  <View style={styles.spaceBetween}>
                    <AppText
                      variant="bodyStrong"
                      color={task.isCompleted ? 'textMuted' : 'text'}
                    >
                      {task.isCompleted ? '☑ ' : '☐ '}
                      {task.title}
                    </AppText>
                    <Badge
                      label={task.isCompleted ? 'DONE' : task.priority.toUpperCase()}
                      tone={task.isCompleted ? 'success' : 'warning'}
                    />
                  </View>
                </Card>
              ))}

              {selectedHolidays.length === 0 &&
              selectedEvents.length === 0 &&
              selectedTasks.length === 0 ? (
                <EmptyState
                  title="Nothing Scheduled"
                  description={`No holidays, events, or tasks on ${selectedIso}. Tap + Event or + Task to plan this day.`}
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* Event Detail Preview BottomSheet */}
      <BottomSheet
        visible={Boolean(previewEvent)}
        title={previewEvent?.title ?? ''}
        subtitle={previewEvent ? formatCivilDisplayDate(previewEvent.startDate) : ''}
        onClose={() => setPreviewEvent(null)}
        footer={
          <Button title="Close" variant="primary" size="sm" onPress={() => setPreviewEvent(null)} />
        }
      >
        {previewEvent ? (
          <View style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[styles.swatchLg, { backgroundColor: previewEvent.colorHex }]} />
              <Badge label={previewEvent.category.toUpperCase()} tone="primary" />
              <Badge
                label={previewEvent.isAllDay ? 'All Day' : previewEvent.startTime ?? 'Timed'}
                tone="neutral"
              />
            </View>

            {previewEvent.location ? (
              <AppText variant="body" color="textSecondary">
                Location: {previewEvent.location}
              </AppText>
            ) : null}

            {previewEvent.notes ? (
              <AppText variant="body">{previewEvent.notes}</AppText>
            ) : (
              <AppText variant="caption" color="textMuted">
                No extra notes added for this event.
              </AppText>
            )}

            {(holidaysByDate.get(previewEvent.startDate) ?? []).length > 0 ? (
              <Card variant="outlined" style={{ borderColor: colors.warning, backgroundColor: colors.warningSoft }}>
                <AppText variant="caption" color="warning">
                  Holiday Overlap: {(holidaysByDate.get(previewEvent.startDate) ?? [])[0]!.titleEn}
                </AppText>
              </Card>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      {/* Add Multi-Color Personal Event Sheet */}
      <BottomSheet
        visible={eventFormOpen}
        title="Add Personal Event"
        subtitle={formatCivilDisplayDate(selectedIso)}
        onClose={() => setEventFormOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setEventFormOpen(false)} />
            <Button title="Save Event" variant="primary" size="sm" onPress={() => void handleSaveEvent()} />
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
          placeholder="Team Sync or Temple Visit"
        />
        <Input
          label="Time (Optional)"
          value={eventTime}
          onChangeText={setEventTime}
          placeholder="09:30"
        />
        <Input
          label="Location (Optional)"
          value={eventLocation}
          onChangeText={setEventLocation}
          placeholder="Chennai"
        />
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Event Color</AppText>
          <View style={styles.chipWrap}>
            {EVENT_COLORS.map((c) => (
              <Chip
                key={c.hex}
                label={c.label}
                selected={eventColorHex === c.hex}
                onPress={() => setEventColorHex(c.hex)}
              />
            ))}
          </View>
        </View>
      </BottomSheet>

      {/* Add Task Sheet */}
      <BottomSheet
        visible={taskFormOpen}
        title="Add Task"
        subtitle={`Due ${selectedIso}`}
        onClose={() => setTaskFormOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setTaskFormOpen(false)} />
            <Button title="Save Task" variant="primary" size="sm" onPress={() => void handleSaveTask()} />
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
          placeholder="Prepare holiday checklist"
        />
        <View style={{ gap: spacing.xs }}>
          <AppText variant="label">Priority</AppText>
          <View style={styles.chipWrap}>
            {TASK_PRIORITIES.map((p) => (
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
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  centerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  weekStripRow: {
    flexDirection: 'row',
    gap: 4,
  },
  weekSlot: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 999,
  },
  taskDot: {
    width: 5,
    height: 5,
    borderRadius: 2,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  yearMonthCard: {
    width: '48%',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  swatchLg: {
    width: 16,
    height: 16,
    borderRadius: 999,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
