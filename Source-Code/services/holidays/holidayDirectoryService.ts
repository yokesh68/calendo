import type { HolidayCategory, HolidayRecord } from '../../types/calendar';

export type DirectoryCategoryFilter =
  | 'all'
  | 'national'
  | 'state'
  | 'public'
  | 'regional'
  | 'restricted'
  | 'optional'
  | 'bank';

export type DirectorySortBy = 'date_asc' | 'date_desc' | 'name_asc' | 'category';

export type DirectoryViewMode = 'live_list' | 'monthly_grouped';

export interface HolidayDirectoryQuery {
  searchQuery: string;
  year: number | 'all';
  month: number | 'all'; // 1..12 or 'all'
  stateCode: string | 'all';
  category: DirectoryCategoryFilter;
  verificationFilter: 'all' | 'confirmed' | 'unverified';
  sortBy: DirectorySortBy;
}

export interface MonthlyHolidayGroup {
  monthKey: string; // YYYY-MM
  monthLabel: string;
  holidays: HolidayRecord[];
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function formatHolidayDateWithDay(isoDate: string): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = WEEKDAY_SHORT[dt.getUTCDay()] ?? '';
  return `${isoDate} · ${day}`;
}

export function getApplicableRegionLabel(holiday: HolidayRecord): string {
  if (holiday.scope === 'national') {
    return holiday.stateCode === 'IN'
      ? 'India (National)'
      : `India · ${holiday.stateCode} (National)`;
  }
  if (holiday.scope === 'regional') {
    return holiday.district
      ? `${holiday.stateCode} · ${holiday.district} (Regional)`
      : `${holiday.stateCode} (Regional)`;
  }
  return holiday.stateCode === 'TN' ? 'Tamil Nadu (Statewide)' : `${holiday.stateCode} (Statewide)`;
}

export function matchesDirectoryCategory(
  holiday: HolidayRecord,
  filter: DirectoryCategoryFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'national') {
    return holiday.category === 'national' || holiday.scope === 'national';
  }
  if (filter === 'state') {
    return holiday.category === 'state' || holiday.scope === 'state';
  }
  if (filter === 'public') {
    return (
      holiday.category === 'public' ||
      holiday.category === 'state' ||
      holiday.category === 'national'
    ) && !holiday.isRestricted && holiday.verificationStatus !== 'unverified';
  }
  if (filter === 'regional') {
    return holiday.category === 'regional' || holiday.scope === 'regional';
  }
  if (filter === 'restricted') {
    return holiday.isRestricted || holiday.category === 'restricted';
  }
  if (filter === 'optional') {
    return holiday.isOptional || holiday.category === 'optional';
  }
  if (filter === 'bank') {
    return holiday.isBankHoliday || holiday.category === 'bank';
  }
  return holiday.category === filter;
}

export function filterAndSortHolidays(
  holidays: HolidayRecord[],
  query: HolidayDirectoryQuery,
): HolidayRecord[] {
  const q = query.searchQuery.trim().toLowerCase();

  const filtered = holidays.filter((h) => {
    if (query.year !== 'all' && h.year !== query.year) {
      return false;
    }

    if (query.month !== 'all') {
      const monthNum = Number(h.holidayDate.slice(5, 7));
      if (monthNum !== query.month) return false;
    }

    if (query.stateCode !== 'all') {
      const matchesState = h.stateCode === query.stateCode || (query.stateCode === 'TN' && h.scope === 'national');
      if (!matchesState) return false;
    }

    if (!matchesDirectoryCategory(h, query.category)) {
      return false;
    }

    if (query.verificationFilter === 'confirmed' && h.verificationStatus === 'unverified') {
      return false;
    }
    if (query.verificationFilter === 'unverified' && h.verificationStatus !== 'unverified') {
      return false;
    }

    if (q) {
      const hay = [
        h.titleEn,
        h.titleTa,
        h.descriptionEn,
        h.descriptionTa,
        h.category,
        h.stateCode,
        h.district ?? '',
        h.goReference ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (query.sortBy) {
      case 'date_desc':
        return b.holidayDate.localeCompare(a.holidayDate);
      case 'name_asc':
        return a.titleEn.localeCompare(b.titleEn);
      case 'category': {
        const catCmp = a.category.localeCompare(b.category);
        return catCmp !== 0 ? catCmp : a.holidayDate.localeCompare(b.holidayDate);
      }
      case 'date_asc':
      default:
        return a.holidayDate.localeCompare(b.holidayDate);
    }
  });

  return sorted;
}

export function groupHolidaysByMonth(holidays: HolidayRecord[]): MonthlyHolidayGroup[] {
  const groups = new Map<string, HolidayRecord[]>();

  for (const h of holidays) {
    const key = h.holidayDate.slice(0, 7); // YYYY-MM
    const list = groups.get(key) ?? [];
    list.push(h);
    groups.set(key, list);
  }

  return [...groups.entries()].map(([monthKey, list]) => {
    const [yStr, mStr] = monthKey.split('-');
    const monthName = MONTH_NAMES[Number(mStr) - 1] ?? mStr;
    return {
      monthKey,
      monthLabel: `${monthName} ${yStr}`,
      holidays: list,
    };
  });
}

export function formatCategoryDisplay(category: HolidayCategory): string {
  switch (category) {
    case 'national':
      return 'National';
    case 'state':
      return 'State';
    case 'public':
      return 'Public';
    case 'regional':
      return 'Regional';
    case 'restricted':
      return 'Restricted';
    case 'optional':
      return 'Optional';
    case 'bank':
      return 'Bank';
    case 'observance':
      return 'Observance';
    case 'gazetted':
      return 'Gazetted';
    case 'festival':
      return 'Festival';
    default:
      return category;
  }
}
