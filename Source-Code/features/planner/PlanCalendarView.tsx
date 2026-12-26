import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  CalendarHeader,
  Card,
  EmptyState,
  MonthGrid,
} from '../../components';
import { useTheme } from '../../hooks/useTheme';
import { buildMonthGridMatrix } from '../../services/calendar/calendarEngineService';
import { buildPlanCalendarDayMap } from '../../services/planner/smartPlannerService';
import type { SmartHolidayPlanBundle } from '../../types/calendar';
import {
  formatCivilDisplayDate,
  MONTH_NAMES_EN,
  parseIsoDateParts,
  shiftYearMonth,
} from '../../utils/calendarDateUtils';

export interface PlanCalendarViewProps {
  bundles: SmartHolidayPlanBundle[];
  todayIso: string;
  onInspectPlan: (bundle: SmartHolidayPlanBundle) => void;
  onOpenMainCalendar?: (startDate: string) => void;
}

export function PlanCalendarView({
  bundles,
  todayIso,
  onInspectPlan,
  onOpenMainCalendar,
}: PlanCalendarViewProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  const initialAnchor = bundles[0]?.plan.startDate ?? todayIso;
  const initialParts = parseIsoDateParts(initialAnchor);

  const [cursor, setCursor] = useState({ year: initialParts.year, month: initialParts.month });
  const [selectedIso, setSelectedIso] = useState(initialAnchor);

  const planDayMap = useMemo(() => buildPlanCalendarDayMap(bundles), [bundles]);

  const monthDays = useMemo(
    () =>
      buildMonthGridMatrix({
        year: cursor.year,
        month: cursor.month,
        todayIso,
        selectedIso,
        holidays: [],
        events: [],
        tasks: [],
        planDayMap,
        colors,
      }),
    [cursor.year, cursor.month, todayIso, selectedIso, planDayMap, colors],
  );

  const dayEntry = planDayMap.get(selectedIso);

  const handleSelectDay = (iso: string) => {
    setSelectedIso(iso);
    const parts = parseIsoDateParts(iso);
    if (parts.year !== cursor.year || parts.month !== cursor.month) {
      setCursor({ year: parts.year, month: parts.month });
    }
  };

  if (bundles.length === 0) {
    return (
      <EmptyState
        title="No Plans on Calendar Yet"
        description="Create a holiday plan first to inspect its spanned dates, milestones, and reminders on the calendar."
      />
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <CalendarHeader
        monthTitle={`${MONTH_NAMES_EN[cursor.month - 1] ?? ''} ${cursor.year}`}
        onPrevMonth={() => setCursor((prev) => shiftYearMonth(prev.year, prev.month, -1))}
        onNextMonth={() => setCursor((prev) => shiftYearMonth(prev.year, prev.month, 1))}
        onTodayPress={() => {
          const p = parseIsoDateParts(todayIso);
          setCursor({ year: p.year, month: p.month });
          setSelectedIso(todayIso);
        }}
      />

      <MonthGrid days={monthDays} onSelectDay={handleSelectDay} />

      <View style={styles.selectedHeader}>
        <View style={{ flex: 1 }}>
          <AppText variant="label" color="primary">
            PLANS ON SELECTED DAY
          </AppText>
          <AppText variant="h3">{formatCivilDisplayDate(selectedIso)}</AppText>
        </View>
        {onOpenMainCalendar ? (
          <Button
            title="Full Calendar"
            size="sm"
            variant="outline"
            onPress={() => onOpenMainCalendar(selectedIso)}
          />
        ) : null}
      </View>

      {dayEntry && dayEntry.activePlans.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          {dayEntry.activePlans.map((bundle) => (
            <Card
              key={bundle.plan.id}
              variant="accent"
              accentColor={bundle.plan.colorHex}
              onPress={() => onInspectPlan(bundle)}
              style={{ gap: spacing.xxs }}
            >
              <View style={styles.rowBetween}>
                <AppText variant="bodyStrong">{bundle.plan.title}</AppText>
                <Badge
                  label={`${bundle.completion.percent}% Done`}
                  tone={bundle.completion.percent === 100 ? 'success' : 'primary'}
                />
              </View>
              <AppText variant="caption" color="textSecondary">
                {bundle.plan.startDate} → {bundle.plan.endDate} · Priority:{' '}
                {bundle.plan.priority.toUpperCase()}
              </AppText>
              <AppText variant="caption" color="primary">
                Tap to manage tasks, milestones & reminders
              </AppText>
            </Card>
          ))}

          {dayEntry.milestones.map(({ plan, item }) => (
            <Card key={item.id} variant="outlined" style={{ gap: 2 }}>
              <View style={styles.rowBetween}>
                <AppText variant="bodyStrong">{item.title}</AppText>
                <Badge label="Milestone" tone="warning" />
              </View>
              <AppText variant="caption" color="textSecondary">
                {plan.plan.title}
              </AppText>
            </Card>
          ))}

          {dayEntry.tasks.map(({ plan, item }) => (
            <Card key={item.id} variant="outlined" style={{ gap: 2 }}>
              <View style={styles.rowBetween}>
                <AppText variant="body">{item.title}</AppText>
                <Badge
                  label={item.isCompleted ? 'Done' : 'Task'}
                  tone={item.isCompleted ? 'success' : 'neutral'}
                />
              </View>
              <AppText variant="caption" color="textSecondary">
                {plan.plan.title}
              </AppText>
            </Card>
          ))}

          {dayEntry.reminders.map(({ plan, reminder }) => (
            <Card key={reminder.id} variant="outlined" style={{ gap: 2 }}>
              <View style={styles.rowBetween}>
                <AppText variant="body">{reminder.label}</AppText>
                <Badge label={`Reminder ${reminder.remindTime}`} tone="secondary" />
              </View>
              <AppText variant="caption" color="textSecondary">
                {plan.plan.title}
              </AppText>
            </Card>
          ))}
        </View>
      ) : (
        <EmptyState
          title="No Holiday Plan on This Date"
          description="Select a dot-highlighted day to view active plans, milestones, or reminders."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
