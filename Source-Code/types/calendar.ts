export type HolidayCategory =
  | 'national'
  | 'state'
  | 'regional'
  | 'restricted'
  | 'optional'
  | 'public'
  | 'gazetted'
  | 'bank'
  | 'observance'
  | 'festival';

export type HolidayScope = 'national' | 'state' | 'regional';

export type VerificationStatus = 'verified' | 'provisional' | 'unverified';

export type TaskPriority = 'low' | 'medium' | 'high';

export type EventRepeatFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type PersonalEventCategory =
  | 'personal'
  | 'family'
  | 'work'
  | 'travel'
  | 'health'
  | 'observance';

export interface IndianStateInfo {
  code: string;
  nameEn: string;
  nameTa: string;
  countryCode: string;
}

export interface HolidayRecord {
  id: string;
  titleEn: string;
  titleTa: string;
  holidayDate: string; // Strict YYYY-MM-DD
  year: number;
  countryCode: string; // e.g. 'IN'
  stateCode: string; // e.g. 'TN' or 'IN'
  district?: string | null;
  category: HolidayCategory;
  scope: HolidayScope;
  descriptionEn: string;
  descriptionTa: string;
  officialNotificationUrl: string | null;
  sourceOrganization: string | null;
  publicationDate: string | null; // YYYY-MM-DD
  verificationStatus: VerificationStatus;
  isGazetted: boolean;
  isRestricted: boolean;
  isOptional: boolean;
  isBankHoliday: boolean;
  goReference: string | null;
  datasetVersion: string;
  updatedAt: string; // ISO-8601 UTC
}

export interface HolidayDatasetRelease {
  id: string;
  year: number;
  stateCode: string;
  version: string;
  sourceOrganization: string;
  officialNotificationUrl: string;
  publicationDate: string;
  recordCount: number;
  appliedAt: string;
}

export interface PersonalEventRecord {
  id: string;
  userId: string;
  linkedHolidayId: string | null;
  title: string;
  notes: string | null; // description
  location: string | null;
  category: PersonalEventCategory | string;
  colorHex: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endTime: string | null; // HH:mm
  isAllDay: boolean;
  reminderMinutes: number | null;
  repeatFrequency: EventRepeatFrequency;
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
