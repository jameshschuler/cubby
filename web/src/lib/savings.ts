import { formatCurrency, formatPercent } from '@/lib/formatters';
import type { UserSettings } from '@/types/app-data';

type SavingsTarget = { mode: 'rate'; rate: number } | { mode: 'yearly-goal'; amount: number };

function getSavingsTarget(settings: UserSettings): SavingsTarget | null {
  if (settings.savingsTargetMode === 'rate') {
    return settings.targetSavingsRate > 0
      ? { mode: 'rate', rate: settings.targetSavingsRate }
      : null;
  }

  return settings.yearlySavingsGoalAmount > 0
    ? { mode: 'yearly-goal', amount: settings.yearlySavingsGoalAmount }
    : null;
}

export function getSavingsTargetLabel(settings: UserSettings): string | null {
  const target = getSavingsTarget(settings);
  if (!target) {
    return null;
  }

  return target.mode === 'rate'
    ? `Suggested savings rate: ${formatPercent(target.rate)} of income`
    : `Yearly savings goal: ${formatCurrency(target.amount)} per year`;
}

export function getSavingsTargetSummary(settings: UserSettings): string {
  const target = getSavingsTarget(settings);
  if (!target) {
    return 'Not set';
  }

  return target.mode === 'rate'
    ? `${formatPercent(target.rate)} savings rate`
    : `${formatCurrency(target.amount)} yearly goal`;
}
