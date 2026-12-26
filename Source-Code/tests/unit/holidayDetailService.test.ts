import { SEED_HOLIDAYS } from '../../database/seeds/holidaysSeed';
import {
  buildHolidayShareMessage,
  formatVerificationStatusLabel,
  getFullWeekdayName,
  OFFICIAL_DISCLAIMER_TEXT,
  subtractDaysFromIso,
} from '../../services/holidays/holidayDetailService';

describe('Phase 10 — Holiday Detail Service', () => {
  test('computes full weekday names and reminder lead dates accurately', () => {
    expect(getFullWeekdayName('2026-01-15')).toBe('Thursday');
    expect(getFullWeekdayName('2027-01-01')).toBe('Friday');
    expect(subtractDaysFromIso('2026-01-15', 1)).toBe('2026-01-14');
    expect(subtractDaysFromIso('2027-01-01', 7)).toBe('2026-12-25');
  });

  test('formats verification status labels and share text with non-government disclaimer', () => {
    expect(formatVerificationStatusLabel('verified')).toBe('Verified Government Notification');
    expect(formatVerificationStatusLabel('provisional')).toBe(
      'Provisional (Subject to Moon Sighting)',
    );
    expect(formatVerificationStatusLabel('unverified')).toBe(
      'Unverified Regional / Cultural Observance',
    );

    const pongal = SEED_HOLIDAYS.find((h) => h.id === 'tn-2026-01-15-pongal')!;
    const msg = buildHolidayShareMessage(pongal);
    expect(msg).toContain('Pongal');
    expect(msg).toContain('2026-01-15 (Thursday)');
    expect(msg).toContain('Tamil Nadu (Statewide)');
    expect(msg).toContain('not an official government approval service');
    expect(OFFICIAL_DISCLAIMER_TEXT).toContain('does not issue, approve, or process');
  });
});
