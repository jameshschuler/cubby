import { formatCurrency, formatPercent } from '@/lib/formatters';
import type { UserSettings } from '@/types/app-data';

export function getSavingsTargetLabel(settings: UserSettings): string | null {
  if (settings.savingsTargetMode === 'rate') {
    return settings.targetSavingsRate > 0
      ? `Suggested savings rate: ${formatPercent(settings.targetSavingsRate)} of income`
      : null;
  }

  return settings.yearlySavingsGoalAmount > 0
    ? `Yearly savings goal: ${formatCurrency(settings.yearlySavingsGoalAmount)} per year`
    : null;
}
