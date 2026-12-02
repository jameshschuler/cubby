import {
  getDaysInContributionMonth,
  getDefaultContributionDay,
  parseContributionDay,
} from '@/lib/contribution-day';

describe('getDefaultContributionDay', () => {
  it.each([
    ['week', '5'],
    ['month', '1'],
    ['year', '01-01'],
  ] as const)('defaults %s contributions to %s', (period, day) => {
    expect(getDefaultContributionDay(period)).toBe(day);
  });
});

describe('getDaysInContributionMonth', () => {
  it('allows Feb 29', () => {
    expect(getDaysInContributionMonth(2)).toBe(29);
    expect(getDaysInContributionMonth(4)).toBe(30);
  });
});

describe('parseContributionDay', () => {
  it.each([
    ['week', undefined, '5'],
    ['week', '1', '1'],
    ['week', '9', '6'],
    ['month', '20', '20'],
    ['month', '05', '5'],
    ['month', '40', '31'],
    ['year', '4-15', '04-15'],
    ['year', '02-31', '02-29'],
    ['year', '13-01', '12-01'],
  ] as const)('reads %s day %s as %s', (period, day, normalizedValue) => {
    expect(parseContributionDay(period, day)).toEqual({ isValid: true, normalizedValue });
  });

  it.each([
    ['week', 'Friday'],
    ['month', 'last'],
    ['year', '04'],
  ] as const)('rejects %s day %s', (period, day) => {
    expect(parseContributionDay(period, day).isValid).toBe(false);
  });
});
