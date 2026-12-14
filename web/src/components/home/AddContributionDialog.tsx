import { AddContributionForm } from '@/components/home/AddContributionForm';
import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { useHomeContext } from '@/contexts/home-context';

export function AddContributionDialog() {
  const { addingGoal, isAdding, addingSession, periodLabel, stopAdding } = useHomeContext();
  const goalName = addingGoal ? addingGoal.name : '';

  return (
    <ResponsiveDialog
      open={isAdding && addingGoal !== null}
      onOpenChange={(open) => !open && stopAdding()}
      title="Add contribution"
      description={periodLabel ? `${goalName} · ${periodLabel}` : goalName}
    >
      {addingGoal && <AddContributionForm key={addingSession} goalId={addingGoal.id} />}
    </ResponsiveDialog>
  );
}
