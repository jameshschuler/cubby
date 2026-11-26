import { useSuspenseQuery } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useContext, useState } from 'react';

import { useRegisterLogoTap, useUpdateSettings } from '@/hooks/useAppDataMutations';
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
  editingRow: GoalProgressRow | null;
  isEditing: boolean;
  editingSession: number;
  selectView: (view: GoalDisplayFilter) => void;
  movePeriod: (direction: -1 | 1) => void;
  startEditing: (goalId: string) => void;
  stopEditing: () => void;
  registerLogoTap: () => void;
}

const HomeContext = createContext<HomeContextValue | null>(null);

export function HomeProvider({ children }: PropsWithChildren) {
  const { data } = useSuspenseQuery(appDataQuery);
  const updateSettings = useUpdateSettings();
  const logoTap = useRegisterLogoTap();
  const [selectedViewOverride, setSelectedViewOverride] = useState<GoalDisplayFilter | null>(null);
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingSession, setEditingSession] = useState(0);

  const selectedView = selectedViewOverride ?? data.settings.defaultView;
  const goalRows = getGoalsForView(data.goals, selectedView).map((goal) => ({
    goal,
    progress: getDisplayedGoalProgress(goal, data.progressEvents, selectedView, anchorDate),
  }));
  const totalSaved = goalRows.reduce((total, row) => total + row.progress, 0);

  const selectView = (view: GoalDisplayFilter) => {
    setSelectedViewOverride(view);
    if (view !== 'one-time') {
      updateSettings.mutate({ defaultView: view });
      setAnchorDate(new Date());
    }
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
    editingRow: goalRows.find((row) => row.goal.id === editingGoalId) ?? null,
    selectView,
    movePeriod,
    isEditing,
    editingSession,
    startEditing: (goalId) => {
      setEditingGoalId(goalId);
      setEditingSession((session) => session + 1);
      setIsEditing(true);
    },
    stopEditing: () => setIsEditing(false),
    registerLogoTap: () => logoTap.mutate(),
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
