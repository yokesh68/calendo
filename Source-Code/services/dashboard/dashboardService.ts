import {
  countEventsInMonth,
  listEventsForDate,
  listUpcomingEvents,
} from '../../database/repositories/eventRepository';
import {
  countHolidaysForYear,
  getHolidaysByMonth,
  getStateByCode,
  getUpcomingHolidays,
} from '../../database/repositories/holidayRepository';
import {
  countTasksInMonth,
  listTasksForUser,
} from '../../database/repositories/taskRepository';
import type { DatabaseAdapter } from '../../database/sqliteClient';
import type { UserProfile, WeekendPolicy } from '../../types/auth';
import type {
  DashboardSnapshot,
  HolidayRecord,
  MonthlyOverviewStats,
  PersonalizationRecommendation,
  TaskRecord,
} from '../../types/calendar';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_NAMES = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export function getTimeGreeting(hour: number): string {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(date: Date): string {
  const dayName = WEEKDAY_NAMES[date.getDay()] ?? '';
  const monthName = MONTH_NAMES[date.getMonth()] ?? '';
  return `${dayName}, ${date.getDate()} ${monthName} ${date.getFullYear()}`;
}

export function diffIsoDays(fromIso: string, toIso: string): number {
  const [fy = 1970, fm = 1, fd = 1] = fromIso.split('-').map(Number);
  const [ty = 1970, tm = 1, td = 1] = toIso.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function formatCountdownLabel(daysRemaining: number): string {
  if (daysRemaining <= 0) return 'Today';
  if (daysRemaining === 1) return 'Tomorrow';
  return `In ${daysRemaining} days`;
}

export function isWeekendByPolicy(date: Date, policy: WeekendPolicy): boolean {
  const dow = date.getDay();
  if (dow === 0) return true;
  if (dow !== 6) return false;

  if (policy === 'sat_sun') return true;
  if (policy === 'sun_only') return false;

  // second_fourth_sat_sun
  const nthSaturday = Math.ceil(date.getDate() / 7);
  return nthSaturday === 2 || nthSaturday === 4;
}

export function computeMonthlyOverview(params: {
  year: number;
  monthIndex: number;
  monthHolidays: HolidayRecord[];
  eventsCount: number;
  tasksCount: number;
  weekendPolicy: WeekendPolicy;
}): MonthlyOverviewStats {
  const { year, monthIndex, monthHolidays, eventsCount, tasksCount, weekendPolicy } = params;
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const holidayDates = new Set(
    monthHolidays
      .filter(
        (h) =>
          h.category !== 'bank' &&
          !h.isRestricted &&
          h.verificationStatus !== 'unverified',
      )
      .map((h) => h.holidayDate),
  );

  let offDaysEstimate = 0;
  for (let d = 1; d <= totalDays; d += 1) {
    const dt = new Date(year, monthIndex, d);
    const iso = toLocalIsoDate(dt);
    if (isWeekendByPolicy(dt, weekendPolicy) || holidayDates.has(iso)) {
      offDaysEstimate += 1;
    }
  }

  return {
    monthLabel: `${MONTH_NAMES[monthIndex]} ${year}`,
    year,
    monthIndex,
    totalDays,
    holidaysCount: monthHolidays.length,
    eventsCount,
    tasksCount,
    offDaysEstimate,
    workingDaysEstimate: Math.max(0, totalDays - offDaysEstimate),
  };
}

export function buildPersonalizationRecommendations(params: {
  profile: UserProfile;
  nextHoliday: { holiday: HolidayRecord; daysRemaining: number } | null;
  pendingTasks: TaskRecord[];
  todayEventsCount: number;
}): PersonalizationRecommendation[] {
  const { profile, nextHoliday, pendingTasks, todayEventsCount } = params;
  const recs: PersonalizationRecommendation[] = [];

  if (nextHoliday) {
    const [y = 2026, m = 1, d = 1] = nextHoliday.holiday.holidayDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const dow = dt.getDay();

    if (dow === 1 || dow === 5) {
      recs.push({
        id: 'rec-natural-long-weekend',
        title: `Long Weekend Ahead: ${nextHoliday.holiday.titleEn}`,
        description: `${nextHoliday.holiday.titleEn} (${nextHoliday.holiday.holidayDate}) falls on a ${WEEKDAY_NAMES[dow]}, giving an automatic 3-day break.`,
        tone: 'success',
        actionRoute: '/(tabs)/holidays',
        actionLabel: 'View Holiday',
      });
    } else if ((dow === 2 || dow === 4) && profile.weekendPolicy === 'sat_sun') {
      const bridgeDay = dow === 2 ? 'Monday' : 'Friday';
      recs.push({
        id: 'rec-bridge-leave',
        title: `1-Day Bridge Tip for ${nextHoliday.holiday.titleEn}`,
        description: `Take ${bridgeDay} off near ${nextHoliday.holiday.holidayDate} to turn this ${WEEKDAY_NAMES[dow]} holiday into a 4-day break.`,
        tone: 'primary',
        actionRoute: '/(tabs)/plans',
        actionLabel: 'Open Plans',
      });
    } else {
      recs.push({
        id: 'rec-next-holiday',
        title: `Prepare for ${nextHoliday.holiday.titleEn}`,
        description: `${formatCountdownLabel(nextHoliday.daysRemaining)} (${nextHoliday.holiday.holidayDate}) in ${profile.stateCode}.`,
        tone: 'primary',
        actionRoute: '/(tabs)/holidays',
        actionLabel: 'Explore Holidays',
      });
    }
  }

  if (pendingTasks.length > 0) {
    const highPriority = pendingTasks.filter((t) => t.priority === 'high').length;
    recs.push({
      id: 'rec-pending-tasks',
      title:
        highPriority > 0
          ? `${highPriority} High-Priority Task${highPriority > 1 ? 's' : ''} Pending`
          : `${pendingTasks.length} Pending Task${pendingTasks.length > 1 ? 's' : ''} to Wrap Up`,
      description: 'Complete or check off pending tasks from the Task Progress section below.',
      tone: 'warning',
    });
  } else if (todayEventsCount === 0) {
    recs.push({
      id: 'rec-clear-schedule',
      title: `Your ${profile.district} Schedule Is Clear Today`,
      description: `You have ${profile.annualRlQuota} Restricted Holiday (RL) days configured—use Quick Actions to add an event or task.`,
      tone: 'success',
      actionRoute: '/(tabs)/profile',
      actionLabel: 'Check Quotas',
    });
  }

  return recs;
}

export async function loadDashboardSnapshot(
  db: DatabaseAdapter,
  profile: UserProfile,
  now: Date = new Date(),
): Promise<DashboardSnapshot> {
  const currentIsoDate = toLocalIsoDate(now);
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const monthOneBased = monthIndex + 1;

  const [
    selectedState,
    totalYearlyHolidays,
    upcomingHolidayRows,
    monthHolidays,
    todayEvents,
    upcomingEvents,
    allTasks,
    monthEventsCount,
    monthTasksCount,
  ] = await Promise.all([
    getStateByCode(db, profile.stateCode),
    countHolidaysForYear(db, year, profile.stateCode),
    getUpcomingHolidays(db, currentIsoDate, profile.stateCode, 6),
    getHolidaysByMonth(db, year, monthOneBased, profile.stateCode),
    listEventsForDate(db, profile.id, currentIsoDate),
    listUpcomingEvents(db, profile.id, currentIsoDate, 5),
    listTasksForUser(db, profile.id),
    countEventsInMonth(db, profile.id, year, monthOneBased),
    countTasksInMonth(db, profile.id, year, monthOneBased),
  ]);

  const upcomingHolidays = upcomingHolidayRows.map((holiday) => ({
    holiday,
    daysRemaining: diffIsoDays(currentIsoDate, holiday.holidayDate),
  }));
  const nextUpcomingHoliday = upcomingHolidays[0] ?? null;

  const pendingTasks = allTasks.filter((t) => !t.isCompleted);
  const completedTasks = allTasks.filter((t) => t.isCompleted);
  const totalTasksCount = allTasks.length;
  const taskCompletionPercent =
    totalTasksCount === 0 ? 0 : Math.round((completedTasks.length / totalTasksCount) * 100);

  const monthlyOverview = computeMonthlyOverview({
    year,
    monthIndex,
    monthHolidays,
    eventsCount: monthEventsCount,
    tasksCount: monthTasksCount,
    weekendPolicy: profile.weekendPolicy,
  });

  const recommendations = buildPersonalizationRecommendations({
    profile,
    nextHoliday: nextUpcomingHoliday,
    pendingTasks,
    todayEventsCount: todayEvents.length,
  });

  return {
    greeting: `${getTimeGreeting(now.getHours())}, ${profile.displayName}`,
    currentIsoDate,
    currentDateFormatted: formatReadableDate(now),
    selectedState,
    district: profile.district,
    nextUpcomingHoliday,
    upcomingHolidays,
    todayEvents,
    upcomingEvents,
    pendingTasks,
    completedTasks,
    pendingTasksCount: pendingTasks.length,
    completedTasksCount: completedTasks.length,
    totalTasksCount,
    taskCompletionPercent,
    totalYearlyHolidays,
    monthlyOverview,
    recommendations,
  };
}
