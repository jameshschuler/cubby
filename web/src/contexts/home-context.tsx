import { useSuspenseQuery } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useContext, useState } from 'react';

import {
  getSavingsRateForView,
  getTargetSavedAmountForView,
  getViewLabel,
  shiftAnchorDate,
} from '@/lib/calculations';
import { getDisplayedGoalProgress, getGoalsForView } from '@/lib/goals';
import { shouldShowOnboarding } from '@/lib/onboarding';
import { appDataQuery } from '@/lib/queries';
import { getSavingsTargetLabel } from '@/lib/savings';
import type { Goal, GoalDisplayFilter } from '@/types/app-data';

export interface GoalProgressRow {
  goal: Goal;
  progress: number;
}

export interface HomeContextValue {
  selectedView: GoalDisplayFilter;
  anchorDate: Date;
  periodLabel: string | null;
  goalRows: GoalProgressRow[];
  totalSaved: number;
  targetSavedAmount: number;
  savingsRate: number | null;
  savingsTargetLabel: string | null;
  showOnboarding: boolean;
  addingRow: GoalProgressRow | null;
  isAdding: boolean;
  addingSession: number;
  selectView: (view: GoalDisplayFilter) => void;
  movePeriod: (direction: -1 | 1) => void;
  startAdding: (goalId: string) => void;
  stopAdding: () => void;
}

const HomeContext = createContext<HomeContextValue | null>(null);

export function HomeProvider({ children }: PropsWithChildren) {
  const { data } = useSuspenseQuery(appDataQuery);
  const [selectedView, setSelectedView] = useState<GoalDisplayFilter>('month');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [addingGoalId, setAddingGoalId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [addingSession, setAddingSession] = useState(0);

  const goalRows = getGoalsForView(data.goals, selectedView, anchorDate).map((goal) => ({
    goal,
    progress: getDisplayedGoalProgress(goal, data.progressEvents, selectedView, anchorDate),
  }));
  const totalSaved = goalRows.reduce((total, row) => total + row.progress, 0);

  const selectView = (view: GoalDisplayFilter) => {
    setSelectedView(view);
    setAnchorDate(new Date());
  };

  const movePeriod = (direction: -1 | 1) => {
    if (selectedView === 'one-time') {
      return;
    }

    setAnchorDate((current) => shiftAnchorDate(selectedView, current, direction));
  };

  const value: HomeContextValue = {
    selectedView,
    anchorDate,
    periodLabel: selectedView === 'one-time' ? null : getViewLabel(selectedView, anchorDate),
    goalRows,
    totalSaved,
    targetSavedAmount: getTargetSavedAmountForView(
      data.settings,
      selectedView,
      goalRows.map((row) => row.goal)
    ),
    savingsRate: getSavingsRateForView(
      totalSaved,
      data.settings.incomeAmount,
      data.settings.incomeFrequency,
      selectedView
    ),
    savingsTargetLabel: getSavingsTargetLabel(data.settings),
    showOnboarding: shouldShowOnboarding(data),
    addingRow: goalRows.find((row) => row.goal.id === addingGoalId) ?? null,
    selectView,
    movePeriod,
    isAdding,
    addingSession,
    startAdding: (goalId) => {
      setAddingGoalId(goalId);
      setAddingSession((session) => session + 1);
      setIsAdding(true);
    },
    stopAdding: () => setIsAdding(false),
  };

  return <HomeContext value={value}>{children}</HomeContext>;
}

export function useHomeContext() {
  const context = useContext(HomeContext);
  if (!context) {
    throw new Error('useHomeContext must be used within a HomeProvider');
  }

  return context;
}
