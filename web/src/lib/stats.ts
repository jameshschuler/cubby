import type { AppData, ProgressEvent } from '@/types/app-data';

export type GoalSelection = 'all' | string;

export interface YearTotal {
  year: number;
  total: number;
}

export interface MonthTotal {
  month: number;
  total: number;
}

export interface MonthlyStats {
  average: number;
  median: number;
  best: MonthTotal | null;
  weakest: MonthTotal | null;
}

function getYear(event: ProgressEvent): number {
  return new Date(event.eventDate).getFullYear();
}

export function getStatsEvents(data: AppData, selection: GoalSelection): ProgressEvent[] {
  return data.progressEvents
    .filter((event) => selection === 'all' || event.goalId === selection)
    .sort((a, b) => Date.parse(b.eventDate) - Date.parse(a.eventDate));
}

export function getTotal(events: ProgressEvent[]): number {
  return events.reduce((total, event) => total + event.amount, 0);
}

export function getEventsInYear(events: ProgressEvent[], year: number): ProgressEvent[] {
  return events.filter((event) => getYear(event) === year);
}

export function getYearTotals(events: ProgressEvent[]): YearTotal[] {
  const totals = new Map<number, number>();
  for (const event of events) {
    totals.set(getYear(event), (totals.get(getYear(event)) ?? 0) + event.amount);
  }

  return [...totals].map(([year, total]) => ({ year, total })).sort((a, b) => b.year - a.year);
}

export function getMonthTotals(yearEvents: ProgressEvent[]): number[] {
  const totals = Array.from({ length: 12 }, () => 0);
  for (const event of yearEvents) {
    totals[new Date(event.eventDate).getMonth()] += event.amount;
  }

  return totals;
}

export function getMonthlyStats(yearEvents: ProgressEvent[]): MonthlyStats {
  const totals = new Map<number, number>();
  for (const event of yearEvents) {
    const month = new Date(event.eventDate).getMonth();
    totals.set(month, (totals.get(month) ?? 0) + event.amount);
  }
  const months = [...totals]
    .map(([month, total]) => ({ month, total }))
    .sort((a, b) => a.total - b.total);

  if (months.length === 0) {
    return { average: 0, median: 0, best: null, weakest: null };
  }

  const middle = Math.floor(months.length / 2);
  const median =
    months.length % 2 === 0
      ? (months[middle - 1].total + months[middle].total) / 2
      : months[middle].total;

  return {
    average: months.reduce((total, month) => total + month.total, 0) / months.length,
    median,
    best: months[months.length - 1],
    weakest: months[0],
  };
}

export function isCurrentYear(year: number | null, today = new Date()): boolean {
  return year === today.getFullYear();
}

export function getGoalName(data: AppData, goalId: string): string {
  return data.goals.find((goal) => goal.id === goalId)?.name ?? 'Deleted goal';
}

export function getMonthName(month: number, format: 'long' | 'short' = 'long'): string {
  return new Date(2000, month, 1).toLocaleDateString(undefined, { month: format });
}
