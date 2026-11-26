import { UpdateContributionForm } from '@/components/home/UpdateContributionForm';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useHomeContext } from '@/contexts/home-context';

export function UpdateContributionDialog() {
  const { editingRow, periodLabel, stopEditing } = useHomeContext();

  return (
    <Dialog open={editingRow !== null} onOpenChange={(open) => !open && stopEditing()}>
      {editingRow && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update contribution</DialogTitle>
            <DialogDescription>
              {editingRow.goal.nickname || editingRow.goal.name}
              {periodLabel && ` · ${periodLabel}`}
            </DialogDescription>
          </DialogHeader>
          <UpdateContributionForm
            key={editingRow.goal.id}
            goalId={editingRow.goal.id}
            progress={editingRow.progress}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
