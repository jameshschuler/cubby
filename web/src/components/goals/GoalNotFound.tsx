import { GoalFormPage } from '@/components/goals/GoalFormPage';

export function GoalNotFound() {
  return (
    <GoalFormPage title="Goal not found">
      <p className="text-sm text-muted-foreground">
        This goal may have been deleted, maybe in another tab.
      </p>
    </GoalFormPage>
  );
}
