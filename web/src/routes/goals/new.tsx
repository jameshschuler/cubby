import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { GoalForm } from '@/components/goals/GoalForm';
import { GoalFormPage } from '@/components/goals/GoalFormPage';
import { GoalsScreen } from '@/components/goals/GoalsScreen';
import { BottomDrawer } from '@/components/layout/BottomDrawer';
import { GoalFormProvider } from '@/contexts/goal-form-context';
import { useAddGoal } from '@/hooks/useAppDataMutations';
import { useIsMobile } from '@/hooks/useIsMobile';
import { emptyGoalFormValues, toGoalInput } from '@/lib/goal-form';

export const Route = createFileRoute('/goals/new')({
  component: NewGoalPage,
});

function NewGoalPage() {
  const navigate = useNavigate();
  const addGoal = useAddGoal();
  const isMobile = useIsMobile();
  const showGoals = () => navigate({ to: '/goals' });

  const form = (
    <GoalForm
      isPending={addGoal.isPending}
      hasSaveError={addGoal.isError}
      onSubmit={(values) => addGoal.mutate(toGoalInput(values), { onSuccess: showGoals })}
    />
  );

  return (
    <GoalFormProvider initialValues={emptyGoalFormValues}>
      {isMobile ? (
        <>
          <GoalsScreen />
          <BottomDrawer
            open
            title="New goal"
            onOpenChange={(open) => !open && !addGoal.isPending && showGoals()}
          >
            {form}
          </BottomDrawer>
        </>
      ) : (
        <GoalFormPage title="New goal">{form}</GoalFormPage>
      )}
    </GoalFormProvider>
  );
}
