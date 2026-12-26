import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Badge,
  CalendarHeader,
  CalendarLegend,
  Card,
  HeaderBar,
  MonthGrid,
  SegmentedTabs,
  type CalendarDayData,
} from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

type CalendarViewMode = 'month' | 'week' | 'agenda';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function buildMonthGridDays(year: number, month: number, selectedIso: string): CalendarDayData[] {
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const todayIso = new Date().toISOString().slice(0, 10);

  const cells: CalendarDayData[] = [];
  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const dayNum = prevMonthDays - i;
    const prevDate = new Date(year, month - 1, dayNum);
    const iso = prevDate.toISOString().slice(0, 10);
    cells.push({
      isoDate: iso,
      dayNumber: dayNum,
      inCurrentMonth: false,
      isSelected: iso === selectedIso,
    });
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const date = new Date(year, month, d);
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dow = date.getDay();
    cells.push({
      isoDate: iso,
      dayNumber: d,
      inCurrentMonth: true,
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
      isWeekend: dow === 0 || dow === 6,
    });
  }

  while (cells.length % 7 !== 0) {
    const idx = cells.length - (startOffset + daysInMonth) + 1;
    const nextDate = new Date(year, month + 1, idx);
    const iso = nextDate.toISOString().slice(0, 10);
    cells.push({
      isoDate: iso,
      dayNumber: idx,
      inCurrentMonth: false,
      isSelected: iso === selectedIso,
    });
  }
  return cells;
}

export default function CalendarTabScreen() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const { date: paramDate } = useLocalSearchParams<{ date?: string }>();
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selectedIso, setSelectedIso] = useState(now.toISOString().slice(0, 10));
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');

  useEffect(() => {
    if (typeof paramDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) {
      const [yStr, mStr] = paramDate.split('-');
      setCursor({ year: Number(yStr), month: Number(mStr) - 1 });
      setSelectedIso(paramDate);
    }
  }, [paramDate]);

  const days = useMemo(
    () => buildMonthGridDays(cursor.year, cursor.month, selectedIso),
    [cursor.year, cursor.month, selectedIso],
  );

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HeaderBar
        title="Calendar"
        subtitle={`${profile.stateCode} · ${profile.district} (No login required)`}
        rightSlot={<Badge label="Guest Ready" tone="primary" />}
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.screenPadding, gap: theme.spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <SegmentedTabs
          options={[
            { value: 'month', label: 'Month' },
            { value: 'week', label: 'Week' },
            { value: 'agenda', label: 'Agenda' },
          ]}
          value={viewMode}
          onChange={setViewMode}
        />

        <Card variant="elevated" padding="md" style={{ gap: theme.spacing.sm }}>
          <CalendarHeader
            monthTitle={`${MONTH_NAMES[cursor.month]} ${cursor.year}`}
            onPrevMonth={() => shiftMonth(-1)}
            onNextMonth={() => shiftMonth(1)}
            onTodayPress={() => {
              const t = new Date();
              setCursor({ year: t.getFullYear(), month: t.getMonth() });
              setSelectedIso(t.toISOString().slice(0, 10));
            }}
          />
          <MonthGrid days={days} onSelectDay={setSelectedIso} />
          <CalendarLegend />
        </Card>

        <Card variant="outlined" style={{ gap: theme.spacing.xs }}>
          <AppText variant="label" color="primary">
            SELECTED DATE
          </AppText>
          <AppText variant="h3">{selectedIso}</AppText>
          <AppText variant="body" color="textSecondary">
            Active view: {viewMode.toUpperCase()}. Verified holiday overlays and personal events
            connect cleanly once the SQLite database layer is added in upcoming phases.
          </AppText>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
