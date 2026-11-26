import type { SelectOption } from '@/components/goals/OptionSelect';
import { accountTypeLabels, accountTypes, categoryLabels, goalCategories } from '@/lib/goals';
import type { AccountType, GoalCategory, RecurringState } from '@/types/app-data';

const none = { value: null, label: 'None' };

export const frequencyOptions: { value: RecurringState; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export const contributionAmountLabels: Record<RecurringState, string> = {
  week: 'Weekly contribution',
  month: 'Monthly contribution',
  year: 'Yearly contribution',
};

export const weekdayOptions: SelectOption<string>[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
].map((label, index) => ({ label, value: String(index) }));

export const monthOptions: SelectOption<string>[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
].map((label, index) => ({ label, value: String(index + 1).padStart(2, '0') }));

const days = Array.from({ length: 31 }, (_, index) => String(index + 1));

export const monthlyDayOptions: SelectOption<string>[] = days.map((day) => ({
  label: day,
  value: day,
}));

export const yearlyDayOptions: SelectOption<string>[] = days.map((day) => ({
  label: day,
  value: day.padStart(2, '0'),
}));

export const categoryOptions: SelectOption<GoalCategory>[] = [
  none,
  ...goalCategories.map((value) => ({ value, label: categoryLabels[value] })),
];

export const accountTypeOptions: SelectOption<AccountType>[] = [
  none,
  ...accountTypes.map((value) => ({ value, label: accountTypeLabels[value] })),
];
