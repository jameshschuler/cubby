import { getGoalProgress } from '@/lib/calculations';
import { formatCurrency } from '@/lib/formatters';
import type {
  AccountType,
  Goal,
  GoalCategory,
  GoalDisplayFilter,
  ProgressEvent,
  ViewPeriod,
} from '@/types/app-data';

const MAX_PROGRESS_PERCENT = 999;

const periodNames: Record<ViewPeriod, string> = {
  week: 'week',
  month: 'month',
  year: 'year',
};

export const goalCategories: GoalCategory[] = [
  'short-term savings',
  'long-term savings',
  'investing',
  'other',
];

export const accountTypes: AccountType[] = [
  'hysa',
  'individual brokerage',
  'roth ira',
  '401k',
  '529',
  'traditional ira',
  'utma',
  'hsa',
  'fidelity cash management',
  'crypto',
  'other',
];

export const categoryLabels: Record<GoalCategory, string> = {
  'short-term savings': 'Short Term',
  'long-term savings': 'Long Term',
  investing: 'Investing',
  other: 'Other',
};

export const accountTypeLabels: Record<AccountType, string> = {
  hysa: 'HYSA',
  'individual brokerage': 'Individual Brokerage',
  'roth ira': 'Roth IRA',
  '401k': '401k',
  '529': '529',
  'traditional ira': 'Traditional IRA',
  utma: 'UTMA',
  hsa: 'HSA',
  'fidelity cash management': 'Fidelity Cash Management',
  crypto: 'Crypto',
  other: 'Other',
};

export const goalFilterLabels: Record<GoalDisplayFilter, string> = {
  week: 'Weekly',
  month: 'Monthly',
  year: 'Yearly',
  'one-time': 'One-time',
};

export function getGoalsForView(goals: Goal[], view: GoalDisplayFilter): Goal[] {
  if (view === 'one-time') {
    return goals.filter((goal) => !goal.isRecurring);
  }

  return goals.filter((goal) => goal.isRecurring && goal.recurringState === view);
}

export function getDisplayedGoalProgress(
  goal: Goal,
  progressEvents: ProgressEvent[],
  view: GoalDisplayFilter,
  anchorDate: Date
): number {
  if (view === 'one-time') {
    return progressEvents
      .filter((event) => event.goalId === goal.id)
      .reduce((total, event) => total + event.amount, 0);
  }

  return getGoalProgress(goal, progressEvents, view, anchorDate);
}

export function getProgressPercent(progress: number, targetAmount: number): number {
  if (targetAmount <= 0) {
    return 0;
  }

  return Math.min(Math.max(0, Math.round((progress / targetAmount) * 100)), MAX_PROGRESS_PERCENT);
}

export function getProgressStatus(percent: number): string {
  return percent >= 100 ? 'Complete' : `${percent}% complete`;
}

export function formatGoalTag(value: string): string {
  return value.replace(
    /(^|[\s-])(\w)/g,
    (_match, separator: string, letter: string) => `${separator}${letter.toUpperCase()}`
  );
}

export function getGoalTags(goal: Goal): string[] {
  return [
    goal.origin && formatGoalTag(goal.origin),
    goal.accountType && accountTypeLabels[goal.accountType],
    goal.category && categoryLabels[goal.category],
  ]
    .filter((tag): tag is string => Boolean(tag))
    .slice(0, 2);
}

export function getGoalScheduleLabel(goal: Goal): string {
  if (!goal.isRecurring) {
    return 'One-time';
  }

  const period = periodNames[goal.recurringState];
  if (goal.autoContributionAmount) {
    return `${formatCurrency(goal.autoContributionAmount)} / ${period} scheduled`;
  }

  return `Every ${period}`;
}
