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
import { useEndGoal } from '@/hooks/useAppDataMutations';
import type { Goal } from '@/types/app-data';

export function EndGoalDialog({ goal }: { goal: Goal }) {
  const endGoal = useEndGoal();

  return (
    <AlertDialog onOpenChange={(open) => !open && endGoal.reset()}>
      <AlertDialogTrigger render={<Button variant="outline" />}>End</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>End {goal.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            It stops showing on Home{goal.isRecurring && ` from this ${goal.period} on`} and records
            no more scheduled contributions. Your stats and its history stay.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {endGoal.isError && <FieldError>Couldn't end this goal. Try again.</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={endGoal.isPending} onClick={() => endGoal.mutate(goal.id)}>
            End goal
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
