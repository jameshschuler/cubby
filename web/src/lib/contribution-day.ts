import type { ViewPeriod } from '@/types/app-data';

export const scheduledContributionLabels: Record<ViewPeriod, string> = {
  week: 'Scheduled weekly contribution',
  month: 'Scheduled monthly contribution',
  year: 'Scheduled yearly contribution',
};

// A leap year, so a yearly contribution can land on Feb 29.
export function getDaysInContributionMonth(month: number): number {
  return new Date(2000, month, 0).getDate();
}

export function getDefaultContributionDay(period: ViewPeriod): string {
  if (period === 'week') {
    return '5';
  }

  if (period === 'year') {
    return '01-01';
  }

  return '1';
}

/**
 * Checks a contribution day and puts it in the form the API expects: a weekday from 0 (Sunday)
 * to 6, a day of the month from 1 to 31, or a month and day such as 04-15. Out-of-range numbers
 * are clamped.
 */
export function parseContributionDay(period: ViewPeriod, day?: string) {
  if (!day) {
    return { isValid: true, normalizedValue: getDefaultContributionDay(period) };
  }

  if (period === 'week' || period === 'month') {
    const parsed = Number.parseInt(day, 10);
    if (Number.isNaN(parsed)) {
      return { isValid: false };
    }

    const normalized =
      period === 'week' ? Math.min(6, Math.max(0, parsed)) : Math.min(31, Math.max(1, parsed));
    return { isValid: true, normalizedValue: String(normalized) };
  }

  const [monthPart, dayPart] = day.split('-');
  const month = Number.parseInt(monthPart ?? '', 10);
  const dayOfMonth = Number.parseInt(dayPart ?? '', 10);

  if (Number.isNaN(month) || Number.isNaN(dayOfMonth)) {
    return { isValid: false };
  }

  const normalizedMonth = Math.max(1, Math.min(12, month));
  const normalizedDay = Math.max(
    1,
    Math.min(getDaysInContributionMonth(normalizedMonth), dayOfMonth)
  );

  return {
    isValid: true,
    normalizedValue: `${String(normalizedMonth).padStart(2, '0')}-${String(normalizedDay).padStart(2, '0')}`,
  };
}
