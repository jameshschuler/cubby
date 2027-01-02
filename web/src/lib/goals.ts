import { getGoalProgress, getPeriodStart } from '@/lib/calculations';
import { formatCurrency, formatDate } from '@/lib/formatters';
import type {
  AccountType,
  Goal,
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

function isShownInPeriod(goal: Goal, view: GoalDisplayFilter, anchorDate: Date): boolean {
  if (!goal.endedAt) {
    return true;
  }

  if (view === 'one-time') {
    return false;
  }

  return getPeriodStart(view, anchorDate) < getPeriodStart(view, new Date(goal.endedAt));
}

export function getGoalsForView(goals: Goal[], view: GoalDisplayFilter, anchorDate: Date): Goal[] {
  return goals.filter(
    (goal) =>
      (view === 'one-time' ? !goal.isRecurring : goal.isRecurring && goal.period === view) &&
      isShownInPeriod(goal, view, anchorDate)
  );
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

  const percent = Math.floor((Math.round(progress * 100) * 100) / Math.round(targetAmount * 100));
  return Math.min(Math.max(0, percent), MAX_PROGRESS_PERCENT);
}

export function getRemainingAmount(progress: number, targetAmount: number): number {
  return Math.max(0, Math.round((targetAmount - progress) * 100) / 100);
}

export function getProgressStatus(percent: number): string {
  return percent >= 100 ? 'Complete' : `${percent}% complete`;
}

export function getAccountTypeTag(goal: Goal, displayName: string): string | null {
  const label = goal.accountType && accountTypeLabels[goal.accountType];
  return label && label !== displayName ? label : null;
}

export interface InstitutionGroup<T> {
  key: string;
  label: string;
  items: T[];
}

export function groupByInstitution<T>(
  items: T[],
  getInstitution: (item: T) => string
): InstitutionGroup<T>[] {
  const groups = new Map<string, InstitutionGroup<T>>();
  for (const item of items) {
    const institution = getInstitution(item).trim().replace(/\s+/g, ' ');
    const key = institution.toLowerCase();
    const group = groups.get(key) ?? { key, label: institution || 'No institution', items: [] };
    group.items.push(item);
    groups.set(key, group);
  }

  return [...groups.values()].sort((a, b) =>
    a.key === '' ? 1 : b.key === '' ? -1 : a.key.localeCompare(b.key)
  );
}

export function getGoalScheduleLabel(goal: Goal): string {
  if (!goal.isRecurring) {
    return 'One-time';
  }

  const period = periodNames[goal.period];
  if (goal.autoContributionAmount && !goal.endedAt) {
    return `${formatCurrency(goal.autoContributionAmount)} / ${period} scheduled`;
  }

  return `Every ${period}`;
}

export function getGoalEndedLabel(goal: Goal): string | null {
  if (!goal.endedAt) {
    return null;
  }

  const hidden = goal.isRecurring
    ? `Home shows it only before that ${periodNames[goal.period]}`
    : 'Home no longer shows it';
  return `Ended on ${formatDate(goal.endedAt)}. ${hidden}.`;
}

export function getGoalDetails(goal: Goal): [label: string, value: string][] {
  const details: [string, string | undefined][] = [
    ['Target', formatCurrency(goal.targetAmount)],
    ['Schedule', getGoalScheduleLabel(goal)],
    ['Institution', goal.institution],
    ['Account type', goal.accountType && accountTypeLabels[goal.accountType]],
  ];
  return details.filter((detail): detail is [string, string] => Boolean(detail[1]));
}
