import type { GoalInput } from '@/lib/repository';
import { parseAmountInput, toAmountInputText } from '@/lib/amount-input';
import {
  getDefaultContributionDay,
  parseContributionDay,
  scheduledContributionLabels,
} from '@/lib/contribution-day';
import { accountTypeLabels } from '@/lib/goals';
import type { AccountType, Goal, ViewPeriod } from '@/types/app-data';

export interface GoalFormValues {
  name: string;
  targetAmount: string;
  isRecurring: boolean;
  period: ViewPeriod;
  hasScheduledContribution: boolean;
  autoContributionAmount: string;
  autoContributionDay: string;
  institution: string;
  accountType?: AccountType;
}

export type GoalFormErrors = Partial<
  Record<'name' | 'targetAmount' | 'autoContributionAmount' | 'autoContributionDay', string>
>;

export const emptyGoalFormValues: GoalFormValues = {
  name: '',
  targetAmount: '',
  isRecurring: true,
  period: 'month',
  hasScheduledContribution: false,
  autoContributionAmount: '',
  autoContributionDay: getDefaultContributionDay('month'),
  institution: '',
};

export function goalToFormValues(goal: Goal): GoalFormValues {
  return {
    name: goal.name,
    targetAmount: toAmountInputText(goal.targetAmount),
    isRecurring: goal.isRecurring,
    period: goal.period,
    hasScheduledContribution: Boolean(goal.autoContributionAmount),
    autoContributionAmount: goal.autoContributionAmount
      ? toAmountInputText(goal.autoContributionAmount)
      : '',
    autoContributionDay:
      parseContributionDay(goal.period, goal.autoContributionDay).normalizedValue ??
      getDefaultContributionDay(goal.period),
    institution: goal.institution,
    accountType: goal.accountType,
  };
}

// The API stores whole cents, so anything under a cent would save as nothing.
const minAmount = 0.01;

export const maxGoalTextLength = 100;

function parsePositiveAmount(value: string): number | null {
  const amount = parseAmountInput(value);
  return value.trim() && Number.isFinite(amount) && amount >= minAmount ? amount : null;
}

function hasActiveSchedule(values: GoalFormValues) {
  return values.isRecurring && values.hasScheduledContribution;
}

export function validateGoalForm(values: GoalFormValues): GoalFormErrors {
  const errors: GoalFormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Account name is required.';
  }

  if (parsePositiveAmount(values.targetAmount) === null) {
    errors.targetAmount = 'Target amount must be greater than 0.';
  }

  if (!hasActiveSchedule(values)) {
    return errors;
  }

  if (parsePositiveAmount(values.autoContributionAmount) === null) {
    errors.autoContributionAmount = `${scheduledContributionLabels[values.period]} must be greater than 0.`;
  }

  if (!parseContributionDay(values.period, values.autoContributionDay).isValid) {
    errors.autoContributionDay = 'Choose a valid contribution schedule for this frequency.';
  }

  return errors;
}

export function toGoalInput(values: GoalFormValues): GoalInput {
  const hasSchedule = hasActiveSchedule(values);

  return {
    name: values.name,
    institution: values.institution,
    accountType: values.accountType,
    targetAmount: parseAmountInput(values.targetAmount),
    isRecurring: values.isRecurring,
    period: values.period,
    autoContributionAmount: hasSchedule
      ? parseAmountInput(values.autoContributionAmount)
      : undefined,
    autoContributionDay: hasSchedule
      ? parseContributionDay(values.period, values.autoContributionDay).normalizedValue
      : undefined,
  };
}

function getNameSuggestion(accountType?: AccountType): string {
  return accountType && accountType !== 'other' ? accountTypeLabels[accountType] : '';
}

export function getNameForAccountType(values: GoalFormValues, accountType?: AccountType): string {
  const suggestion = getNameSuggestion(accountType);
  const nameIsSuggested = values.name.trim() === getNameSuggestion(values.accountType);
  return suggestion && nameIsSuggested ? suggestion : values.name;
}
