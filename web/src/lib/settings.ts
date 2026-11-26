import { parseNonNegativeAmount } from '@/lib/amount-input';
import { formatCurrency } from '@/lib/formatters';
import type { UserSettings } from '@/types/app-data';

export function getIncomeSummary(settings: UserSettings): string {
  if (settings.incomeAmount <= 0) {
    return 'Not set';
  }

  const frequency = settings.incomeFrequency === 'monthly' ? 'Monthly' : 'Yearly';
  return `${formatCurrency(settings.incomeAmount)} · ${frequency}`;
}

export function parseSavingsRate(percentText: string): number | null {
  const percent = parseNonNegativeAmount(percentText.replace(/%\s*$/, ''));
  return percent !== null && percent <= 100 ? percent / 100 : null;
}

export function getExportFileName(date: Date): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

  return `cubby-export-${day}.json`;
}
