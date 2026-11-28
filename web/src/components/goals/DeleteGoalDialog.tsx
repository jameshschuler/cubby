import { Trash2 } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { useDeleteGoal } from '@/hooks/useAppDataMutations';
import type { Goal } from '@/types/app-data';

export function DeleteGoalDialog({ goal }: { goal: Goal }) {
  const deleteGoal = useDeleteGoal();
  const remove = (removeAssociatedData: boolean) =>
    deleteGoal.mutate({ goalId: goal.id, removeAssociatedData });

  return (
    <AlertDialog onOpenChange={(open) => !open && deleteGoal.reset()}>
      <AlertDialogTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${goal.name}`} />}
      >
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {goal.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Keep its contribution history to still count it in your stats, or remove the history
            too.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteGoal.isError && <FieldError>Couldn't delete this goal. Try again.</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="outline"
            disabled={deleteGoal.isPending}
            onClick={() => remove(false)}
          >
            Keep history
          </AlertDialogAction>
          <AlertDialogAction
            variant="destructive"
            disabled={deleteGoal.isPending}
            onClick={() => remove(true)}
          >
            Delete history too
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
