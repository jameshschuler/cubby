import { AddContributionForm } from '@/components/home/AddContributionForm';
import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { useHomeContext } from '@/contexts/home-context';

export function AddContributionDialog() {
  const { addingRow, isAdding, addingSession, periodLabel, stopAdding } = useHomeContext();
  const goalName = addingRow ? addingRow.goal.name : '';

  return (
    <ResponsiveDialog
      open={isAdding && addingRow !== null}
      onOpenChange={(open) => !open && stopAdding()}
      title="Add contribution"
      description={periodLabel ? `${goalName} · ${periodLabel}` : goalName}
      fullHeight
    >
      {addingRow && <AddContributionForm key={addingSession} />}
    </ResponsiveDialog>
  );
}
