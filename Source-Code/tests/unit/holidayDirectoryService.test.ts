import { SEED_HOLIDAYS } from '../../database/seeds/holidaysSeed';
import {
  filterAndSortHolidays,
  formatHolidayDateWithDay,
  getApplicableRegionLabel,
  groupHolidaysByMonth,
  type HolidayDirectoryQuery,
} from '../../services/holidays/holidayDirectoryService';

const BASE_QUERY: HolidayDirectoryQuery = {
  searchQuery: '',
  year: 2026,
  month: 'all',
  stateCode: 'TN',
  category: 'all',
  verificationFilter: 'all',
  sortBy: 'date_asc',
};

describe('Phase 9 — Holiday Directory Service (Filter, Sort, Group, Region)', () => {
  test('filters accurately by category across national, state, public, regional, restricted, and optional', () => {
    const national = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, category: 'national' });
    expect(national.some((h) => h.titleEn === 'Republic Day')).toBe(true);

    const state = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, category: 'state' });
    expect(state.some((h) => h.titleEn === 'Pongal')).toBe(true);

    const pub = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, category: 'public' });
    expect(pub.some((h) => h.titleEn === 'Pongal')).toBe(true);
    expect(pub.every((h) => !h.isRestricted && h.verificationStatus !== 'unverified')).toBe(true);

    const regional = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, category: 'regional' });
    expect(regional.some((h) => h.district === 'Madurai')).toBe(true);

    const restricted = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, category: 'restricted' });
    expect(restricted.some((h) => h.titleEn.includes('Bhogi'))).toBe(true);

    const optional = filterAndSortHolidays(SEED_HOLIDAYS, {
      ...BASE_QUERY,
      stateCode: 'all',
      category: 'optional',
    });
    expect(optional.some((h) => h.titleEn === 'Holi')).toBe(true);
  });

  test('filters by month, year, state, and bilingual search query', () => {
    const jan2027 = filterAndSortHolidays(SEED_HOLIDAYS, {
      ...BASE_QUERY,
      year: 2027,
      month: 1,
    });
    expect(jan2027.every((h) => h.holidayDate.startsWith('2027-01'))).toBe(true);
    expect(jan2027.some((h) => h.titleEn === 'Thai Poosam')).toBe(true);

    const tamilSearch = filterAndSortHolidays(SEED_HOLIDAYS, {
      ...BASE_QUERY,
      year: 'all',
      stateCode: 'all',
      searchQuery: 'பொங்கல்',
    });
    expect(tamilSearch.length).toBeGreaterThanOrEqual(2);
  });

  test('sorts by date_asc, date_desc, name_asc, and category, and groups by month', () => {
    const desc = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, sortBy: 'date_desc' });
    expect(desc[0]!.holidayDate >= desc[desc.length - 1]!.holidayDate).toBe(true);

    const alpha = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, sortBy: 'name_asc' });
    expect(alpha[0]!.titleEn.localeCompare(alpha[1]!.titleEn)).toBeLessThanOrEqual(0);

    const asc = filterAndSortHolidays(SEED_HOLIDAYS, { ...BASE_QUERY, sortBy: 'date_asc' });
    const grouped = groupHolidaysByMonth(asc);
    expect(grouped[0]!.monthKey).toBe('2026-01');
    expect(grouped[0]!.monthLabel).toBe('January 2026');
  });

  test('formats date with weekday and applicable region labels cleanly', () => {
    expect(formatHolidayDateWithDay('2026-01-15')).toBe('2026-01-15 · Thu');

    const pongal = SEED_HOLIDAYS.find((h) => h.id === 'tn-2026-01-15-pongal')!;
    expect(getApplicableRegionLabel(pongal)).toBe('Tamil Nadu (Statewide)');

    const madurai = SEED_HOLIDAYS.find((h) => h.id === 'tn-2026-04-21-chithirai-madurai')!;
    expect(getApplicableRegionLabel(madurai)).toBe('TN · Madurai (Regional)');

    const holi = SEED_HOLIDAYS.find((h) => h.id === 'in-2026-03-04-holi')!;
    expect(getApplicableRegionLabel(holi)).toBe('India (National)');
  });
});
