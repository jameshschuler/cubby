import type { AppData } from '@/types/app-data';

export function deleteGoalState(
  data: AppData,
  goalId: string,
  removeAssociatedData = true
): AppData {
  return {
    ...data,
    goals: data.goals.filter((goal) => goal.id !== goalId),
    progressEvents: removeAssociatedData
      ? data.progressEvents.filter((event) => event.goalId !== goalId)
      : data.progressEvents,
  };
}
