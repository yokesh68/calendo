export type HolidayCategory =
  | 'public'
  | 'gazetted'
  | 'restricted'
  | 'bank'
  | 'observance'
  | 'festival';

export type HolidayScope = 'national' | 'state' | 'regional';

export type TaskPriority = 'low' | 'medium' | 'high';

export interface IndianStateInfo {
  code: string;
  nameEn: string;
  nameTa: string;
}

export interface HolidayRecord {
  id: string;
  stateCode: string;
  holidayDate: string; // YYYY-MM-DD
  year: number;
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  category: HolidayCategory;
  scope: HolidayScope;
  isGazetted: boolean;
  isRestricted: boolean;
  isBankHoliday: boolean;
  goReference: string | null;
  updatedAt: string;
}

export interface PersonalEventRecord {
  id: string;
  userId: string;
  linkedHolidayId: string | null;
  title: string;
  notes: string | null;
  location: string | null;
  category: string;
  colorHex: string;
  startDate: string; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endTime: string | null;
  isAllDay: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TaskRecord {
  id: string;
  userId: string;
  linkedHolidayId: string | null;
  linkedEventId: string | null;
  title: string;
  notes: string | null;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  dueTime: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface UpcomingHolidayItem {
  holiday: HolidayRecord;
  daysRemaining: number;
}

export interface MonthlyOverviewStats {
  monthLabel: string;
  year: number;
  monthIndex: number; // 0..11
  totalDays: number;
  holidaysCount: number;
  eventsCount: number;
  tasksCount: number;
  offDaysEstimate: number;
  workingDaysEstimate: number;
}

export interface PersonalizationRecommendation {
  id: string;
  title: string;
  description: string;
  tone: 'primary' | 'success' | 'warning';
  actionRoute?: '/(tabs)/holidays' | '/(tabs)/calendar' | '/(tabs)/plans' | '/(tabs)/profile';
  actionLabel?: string;
}

export interface DashboardSnapshot {
  greeting: string;
  currentIsoDate: string;
  currentDateFormatted: string;
  selectedState: IndianStateInfo;
  district: string;
  nextUpcomingHoliday: UpcomingHolidayItem | null;
  upcomingHolidays: UpcomingHolidayItem[];
  todayEvents: PersonalEventRecord[];
  upcomingEvents: PersonalEventRecord[];
  pendingTasks: TaskRecord[];
  completedTasks: TaskRecord[];
  pendingTasksCount: number;
  completedTasksCount: number;
  totalTasksCount: number;
  taskCompletionPercent: number;
  totalYearlyHolidays: number;
  monthlyOverview: MonthlyOverviewStats;
  recommendations: PersonalizationRecommendation[];
}
