import { useSuspenseQuery } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useContext, useState } from 'react';

import {
  getIncomeAmountForSelectedYear,
  getSavingsRateForSelectedYear,
  getTargetSavedAmountForView,
} from '@/lib/calculations';
import { appDataQuery } from '@/lib/queries';
import {
  getEventsInYear,
  getMonthlyStats,
  getMonthTotals,
  getStatsEvents,
  getTotal,
  getYearTotals,
  type GoalSelection,
  isCurrentYear,
  type MonthlyStats,
  type YearTotal,
} from '@/lib/stats';
import type { Goal, ProgressEvent, SavingsTargetMode } from '@/types/app-data';

export interface StatsContextValue {
  goals: Goal[];
  selection: GoalSelection;
  selectedGoal: Goal | null;
  selectGoal: (selection: GoalSelection) => void;
  yearTotals: YearTotal[];
  year: number | null;
  isYearInProgress: boolean;
  selectYear: (year: number) => void;
  allTimeTotal: number;
  yearTotal: number;
  yearEvents: ProgressEvent[];
  monthTotals: number[];
  monthlyStats: MonthlyStats;
  overallYearSaved: number;
  overallYearIncome: number | null;
  overallYearRate: number | null;
  yearTarget: number;
  savingsTargetMode: SavingsTargetMode;
}

const StatsContext = createContext<StatsContextValue | null>(null);

export function StatsProvider({ children }: PropsWithChildren) {
  const { data } = useSuspenseQuery(appDataQuery);
  const [goalSelection, setGoalSelection] = useState<GoalSelection>('all');
  const [yearSelection, setYearSelection] = useState<number | null>(null);

  const selectedGoal = data.goals.find((goal) => goal.id === goalSelection) ?? null;
  const selection = selectedGoal ? selectedGoal.id : 'all';
  const events = getStatsEvents(data, selection);
  const yearTotals = getYearTotals(events);
  const year = yearTotals.some((entry) => entry.year === yearSelection)
    ? yearSelection
    : (yearTotals[0]?.year ?? null);
  const yearEvents = year === null ? [] : getEventsInYear(events, year);
  const overallYearSaved = year === null ? 0 : getTotal(getEventsInYear(data.progressEvents, year));
  const { incomeAmount, incomeFrequency } = data.settings;

  const value: StatsContextValue = {
    goals: data.goals,
    selection,
    selectedGoal,
    selectGoal: setGoalSelection,
    yearTotals,
    year,
    isYearInProgress: isCurrentYear(year),
    selectYear: setYearSelection,
    allTimeTotal: getTotal(events),
    yearTotal: getTotal(yearEvents),
    yearEvents,
    monthTotals: getMonthTotals(yearEvents),
    monthlyStats: getMonthlyStats(yearEvents),
    overallYearSaved,
    overallYearIncome: getIncomeAmountForSelectedYear(incomeAmount, incomeFrequency, year),
    overallYearRate: getSavingsRateForSelectedYear(
      overallYearSaved,
      incomeAmount,
      incomeFrequency,
      year
    ),
    yearTarget: getTargetSavedAmountForView(data.settings, 'year', data.goals),
    savingsTargetMode: data.settings.savingsTargetMode,
  };

  return <StatsContext value={value}>{children}</StatsContext>;
}

export function useStatsContext() {
  const context = useContext(StatsContext);
  if (!context) {
    throw new Error('useStatsContext must be used within a StatsProvider');
  }

  return context;
}
