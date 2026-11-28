import type { GoalInput } from '@/lib/app-data-updates';
import { parseAmountInput, toAmountInputText } from '@/lib/amount-input';
import {
  getDefaultAutoContributionAnchor,
  parseAutoContributionAnchor,
  scheduledContributionLabels,
} from '@/lib/automatic-contributions';
import { accountTypeLabels } from '@/lib/goals';
import type { AccountType, Goal, RecurringState } from '@/types/app-data';

export interface GoalFormValues {
  name: string;
  targetAmount: string;
  isRecurring: boolean;
  recurringState: RecurringState;
  hasScheduledContribution: boolean;
  autoContributionAmount: string;
  autoContributionAnchor: string;
  origin: string;
  accountType?: AccountType;
}

export type GoalFormErrors = Partial<
  Record<'name' | 'targetAmount' | 'autoContributionAmount' | 'autoContributionAnchor', string>
>;

export const emptyGoalFormValues: GoalFormValues = {
  name: '',
  targetAmount: '',
  isRecurring: true,
  recurringState: 'month',
  hasScheduledContribution: false,
  autoContributionAmount: '',
  autoContributionAnchor: getDefaultAutoContributionAnchor('month'),
  origin: '',
};

export function goalToFormValues(goal: Goal): GoalFormValues {
  return {
    name: goal.name,
    targetAmount: toAmountInputText(goal.targetAmount),
    isRecurring: goal.isRecurring,
    recurringState: goal.recurringState,
    hasScheduledContribution: Boolean(goal.autoContributionAmount),
    autoContributionAmount: goal.autoContributionAmount
      ? toAmountInputText(goal.autoContributionAmount)
      : '',
    autoContributionAnchor:
      parseAutoContributionAnchor(goal.recurringState, goal.autoContributionAnchor)
        .normalizedValue ?? getDefaultAutoContributionAnchor(goal.recurringState),
    origin: goal.origin,
    accountType: goal.accountType,
  };
}

function parsePositiveAmount(value: string): number | null {
  const amount = parseAmountInput(value);
  return value.trim() && Number.isFinite(amount) && amount > 0 ? amount : null;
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
    errors.autoContributionAmount = `${scheduledContributionLabels[values.recurringState]} must be greater than 0.`;
  }

  if (!parseAutoContributionAnchor(values.recurringState, values.autoContributionAnchor).isValid) {
    errors.autoContributionAnchor = 'Choose a valid contribution schedule for this frequency.';
  }

  return errors;
}

export function toGoalInput(values: GoalFormValues, nickname = ''): GoalInput {
  const hasSchedule = hasActiveSchedule(values);

  return {
    name: values.name,
    nickname,
    origin: values.origin,
    accountType: values.accountType,
    targetAmount: parseAmountInput(values.targetAmount),
    isRecurring: values.isRecurring,
    recurringState: values.recurringState,
    autoContributionAmount: hasSchedule
      ? parseAmountInput(values.autoContributionAmount)
      : undefined,
    autoContributionAnchor: hasSchedule
      ? parseAutoContributionAnchor(values.recurringState, values.autoContributionAnchor)
          .normalizedValue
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
