import type { CalendarDayData, DayIndicatorKind } from '../../components/calendar/DayCell';
import type { ColorTokens } from '../../types/theme';
import type { HolidayRecord, PersonalEventRecord, TaskRecord } from '../../types/calendar';
import type { PlanCalendarDayEntry } from '../planner/smartPlannerService';
import {
  addDaysCivil,
  formatIsoDateParts,
  getDaysInMonthCivil,
  getWeekdayIndexCivil,
  MONTH_NAMES_EN,
  MONTH_SHORT_EN,
  parseIsoDateParts,
  shiftYearMonth,
  WEEKDAY_SHORT_EN,
} from '../../utils/calendarDateUtils';
import { doesPersonalEventOccurOnDate } from '../events/personalEventService';

export interface CalendarDaySummary {
  isoDate: string;
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
}

export interface WeekDaySlot {
  isoDate: string;
  dayNumber: number;
  weekdayShort: string;
  isToday: boolean;
  isSelected: boolean;
  isWeekend: boolean;
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
  dotColors: string[];
}

export interface YearMonthOverview {
  year: number;
  month: number; // 1..12
  monthName: string;
  shortName: string;
  daysInMonth: number;
  firstWeekday: number; // 0..6
  holidayCount: number;
  eventCount: number;
  taskCount: number;
  holidayDays: number[];
  eventDays: number[];
}

export function getHolidayColorForTheme(holiday: HolidayRecord, colors: ColorTokens): string {
  if (holiday.isRestricted || holiday.category === 'restricted') return colors.restrictedHoliday;
  if (holiday.category === 'bank') return colors.bankHoliday;
  if (holiday.category === 'regional') return colors.festival;
  if (holiday.isGazetted || holiday.category === 'national') return colors.gazetted;
  return colors.publicHoliday;
}

export function mapHolidayToIndicatorKind(holiday: HolidayRecord): DayIndicatorKind {
  if (holiday.isRestricted || holiday.category === 'restricted') return 'restricted';
  if (holiday.category === 'bank') return 'bank';
  if (holiday.category === 'regional') return 'festival';
  if (holiday.isGazetted || holiday.category === 'national') return 'gazetted';
  return 'public';
}

export function buildDayCellData(params: {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  todayIso: string;
  selectedIso: string;
  holidaysByDate: Map<string, HolidayRecord[]>;
  eventsByDate: Map<string, PersonalEventRecord[]>;
  tasksByDate: Map<string, TaskRecord[]>;
  planDayMap?: Map<string, PlanCalendarDayEntry>;
  colors: ColorTokens;
}): CalendarDayData {
  const {
    isoDate,
    dayNumber,
    inCurrentMonth,
    todayIso,
    selectedIso,
    holidaysByDate,
    eventsByDate,
    tasksByDate,
    planDayMap,
    colors,
  } = params;

  const dayHolidays = holidaysByDate.get(isoDate) ?? [];
  const dayEvents = eventsByDate.get(isoDate) ?? [];
  const dayTasks = tasksByDate.get(isoDate) ?? [];
  const dayPlans = planDayMap?.get(isoDate);
  const dow = getWeekdayIndexCivil(isoDate);

  const indicators: DayIndicatorKind[] = [
    ...dayHolidays.map(mapHolidayToIndicatorKind),
    ...(dayEvents.length > 0 ? (['event'] as DayIndicatorKind[]) : []),
  ];

  // Preserve multi-event colors (personal event custom colors, plan colors, + holiday category colors)
  const dotColors: string[] = [
    ...dayHolidays.map((h) => getHolidayColorForTheme(h, colors)),
    ...dayEvents.map((e) => e.colorHex),
    ...(dayPlans?.activePlans.map((p) => p.plan.colorHex) ?? []),
  ];

  const planTasksCount = dayPlans?.tasks.length ?? 0;
  const planPendingTasks =
    dayPlans?.tasks.filter((entry) => !entry.item.isCompleted).length ?? 0;
  const pendingTasksCount = dayTasks.filter((t) => !t.isCompleted).length + planPendingTasks;

  return {
    isoDate,
    dayNumber,
    inCurrentMonth,
    isToday: isoDate === todayIso,
    isSelected: isoDate === selectedIso,
    isWeekend: dow === 0 || dow === 6,
    indicators,
    dotColors,
    taskCount: dayTasks.length + planTasksCount,
    pendingTaskCount: pendingTasksCount,
  };
}

export function groupItemsByDate(params: {
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
}): {
  holidaysByDate: Map<string, HolidayRecord[]>;
  eventsByDate: Map<string, PersonalEventRecord[]>;
  tasksByDate: Map<string, TaskRecord[]>;
} {
  const holidaysByDate = new Map<string, HolidayRecord[]>();
  const eventsByDate = new Map<string, PersonalEventRecord[]>();
  const tasksByDate = new Map<string, TaskRecord[]>();

  for (const h of params.holidays) {
    const list = holidaysByDate.get(h.holidayDate) ?? [];
    list.push(h);
    holidaysByDate.set(h.holidayDate, list);
  }
  for (const e of params.events) {
    if (e.repeatFrequency === 'none' && e.endDate === e.startDate) {
      const list = eventsByDate.get(e.startDate) ?? [];
      list.push(e);
      eventsByDate.set(e.startDate, list);
    } else if (e.repeatFrequency === 'none') {
      let cur = e.startDate;
      let guard = 0;
      while (cur <= e.endDate && guard < 366) {
        const list = eventsByDate.get(cur) ?? [];
        list.push(e);
        eventsByDate.set(cur, list);
        cur = addDaysCivil(cur, 1);
        guard += 1;
      }
    } else {
      // Expand recurring events within the year of their startDate or holidays present
      const yearRef = params.holidays[0]?.year ?? Number(e.startDate.slice(0, 4));
      let cur = formatIsoDateParts(yearRef, 1, 1);
      const endOfYear = formatIsoDateParts(yearRef, 12, 31);
      while (cur <= endOfYear) {
        if (doesPersonalEventOccurOnDate(e, cur)) {
          const list = eventsByDate.get(cur) ?? [];
          list.push(e);
          eventsByDate.set(cur, list);
        }
        cur = addDaysCivil(cur, 1);
      }
    }
  }
  for (const t of params.tasks) {
    if (!t.dueDate) continue;
    const list = tasksByDate.get(t.dueDate) ?? [];
    list.push(t);
    tasksByDate.set(t.dueDate, list);
  }

  return { holidaysByDate, eventsByDate, tasksByDate };
}

/**
 * Generates exact timezone-safe 7-column calendar cells for (year, monthOneBased).
 */
export function buildMonthGridMatrix(params: {
  year: number;
  month: number; // 1..12
  todayIso: string;
  selectedIso: string;
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
  planDayMap?: Map<string, PlanCalendarDayEntry>;
  colors: ColorTokens;
}): CalendarDayData[] {
  const { year, month, todayIso, selectedIso, holidays, events, tasks, planDayMap, colors } =
    params;
  const { holidaysByDate, eventsByDate, tasksByDate } = groupItemsByDate({
    holidays,
    events,
    tasks,
  });

  const firstIso = formatIsoDateParts(year, month, 1);
  const startOffset = getWeekdayIndexCivil(firstIso);
  const daysInMonth = getDaysInMonthCivil(year, month);

  const prev = shiftYearMonth(year, month, -1);
  const prevMonthDays = getDaysInMonthCivil(prev.year, prev.month);

  const cells: CalendarDayData[] = [];

  for (let i = startOffset - 1; i >= 0; i -= 1) {
    const dayNum = prevMonthDays - i;
    const iso = formatIsoDateParts(prev.year, prev.month, dayNum);
    cells.push(
      buildDayCellData({
        isoDate: iso,
        dayNumber: dayNum,
        inCurrentMonth: false,
        todayIso,
        selectedIso,
        holidaysByDate,
        eventsByDate,
        tasksByDate,
        planDayMap,
        colors,
      }),
    );
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const iso = formatIsoDateParts(year, month, d);
    cells.push(
      buildDayCellData({
        isoDate: iso,
        dayNumber: d,
        inCurrentMonth: true,
        todayIso,
        selectedIso,
        holidaysByDate,
        eventsByDate,
        tasksByDate,
        planDayMap,
        colors,
      }),
    );
  }

  const next = shiftYearMonth(year, month, 1);
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    const iso = formatIsoDateParts(next.year, next.month, nextDay);
    cells.push(
      buildDayCellData({
        isoDate: iso,
        dayNumber: nextDay,
        inCurrentMonth: false,
        todayIso,
        selectedIso,
        holidaysByDate,
        eventsByDate,
        tasksByDate,
        planDayMap,
        colors,
      }),
    );
    nextDay += 1;
  }

  return cells;
}

/**
 * Generates the 7-day Sunday-to-Saturday week strip containing selectedIso.
 */
export function buildWeekStrip(params: {
  selectedIso: string;
  todayIso: string;
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
  planDayMap?: Map<string, PlanCalendarDayEntry>;
  colors: ColorTokens;
}): WeekDaySlot[] {
  const { selectedIso, todayIso, holidays, events, tasks, planDayMap, colors } = params;
  const { holidaysByDate, eventsByDate, tasksByDate } = groupItemsByDate({
    holidays,
    events,
    tasks,
  });

  const dow = getWeekdayIndexCivil(selectedIso);
  const sundayIso = addDaysCivil(selectedIso, -dow);

  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysCivil(sundayIso, i);
    const { day } = parseIsoDateParts(iso);
    const dayHolidays = holidaysByDate.get(iso) ?? [];
    const dayEvents = eventsByDate.get(iso) ?? [];
    const dayTasks = tasksByDate.get(iso) ?? [];
    const dayPlans = planDayMap?.get(iso);

    return {
      isoDate: iso,
      dayNumber: day,
      weekdayShort: WEEKDAY_SHORT_EN[i] ?? '',
      isToday: iso === todayIso,
      isSelected: iso === selectedIso,
      isWeekend: i === 0 || i === 6,
      holidays: dayHolidays,
      events: dayEvents,
      tasks: dayTasks,
      dotColors: [
        ...dayHolidays.map((h) => getHolidayColorForTheme(h, colors)),
        ...dayEvents.map((e) => e.colorHex),
        ...(dayPlans?.activePlans.map((p) => p.plan.colorHex) ?? []),
      ],
    };
  });
}

/**
 * Generates 12 monthly summaries for the Yearly Overview screen.
 */
export function buildYearOverview(params: {
  year: number;
  holidays: HolidayRecord[];
  events: PersonalEventRecord[];
  tasks: TaskRecord[];
}): YearMonthOverview[] {
  const { year, holidays, events, tasks } = params;
  const yearPrefix = `${year}-`;

  return Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    const prefix = `${yearPrefix}${String(month).padStart(2, '0')}`;
    const mHolidays = holidays.filter((h) => h.holidayDate.startsWith(prefix));
    const mEvents = events.filter((e) => e.startDate.startsWith(prefix));
    const mTasks = tasks.filter((t) => Boolean(t.dueDate?.startsWith(prefix)));

    return {
      year,
      month,
      monthName: MONTH_NAMES_EN[idx] ?? '',
      shortName: MONTH_SHORT_EN[idx] ?? '',
      daysInMonth: getDaysInMonthCivil(year, month),
      firstWeekday: getWeekdayIndexCivil(formatIsoDateParts(year, month, 1)),
      holidayCount: mHolidays.length,
      eventCount: mEvents.length,
      taskCount: mTasks.length,
      holidayDays: Array.from(new Set(mHolidays.map((h) => Number(h.holidayDate.slice(8, 10))))),
      eventDays: Array.from(new Set(mEvents.map((e) => Number(e.startDate.slice(8, 10))))),
    };
  });
}
