import { UpdateContributionForm } from '@/components/home/UpdateContributionForm';
import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { useHomeContext } from '@/contexts/home-context';

export function UpdateContributionDialog() {
  const { editingRow, isEditing, editingSession, periodLabel, stopEditing } = useHomeContext();
  const goalName = editingRow ? editingRow.goal.nickname || editingRow.goal.name : '';

  return (
    <ResponsiveDialog
      open={isEditing && editingRow !== null}
      onOpenChange={(open) => !open && stopEditing()}
      title="Update contribution"
      description={periodLabel ? `${goalName} · ${periodLabel}` : goalName}
    >
      {editingRow && (
        <UpdateContributionForm
          key={editingSession}
          goalId={editingRow.goal.id}
          progress={editingRow.progress}
        />
      )}
    </ResponsiveDialog>
  );
}
