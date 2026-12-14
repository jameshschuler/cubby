import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { GoalForm } from '@/components/goals/GoalForm';
import { GoalFormPage } from '@/components/goals/GoalFormPage';
import { GoalNotFound } from '@/components/goals/GoalNotFound';
import { GoalFormProvider } from '@/contexts/goal-form-context';
import { useUpdateGoal } from '@/hooks/useAppDataMutations';
import { goalToFormValues, toGoalInput } from '@/lib/goal-form';
import { appDataQuery } from '@/lib/queries';

export const Route = createFileRoute('/goals/$goalId/edit')({
  component: EditGoalPage,
});

function EditGoalPage() {
  const { goalId } = Route.useParams();
  const { data } = useSuspenseQuery(appDataQuery);
  const navigate = useNavigate();
  const updateGoal = useUpdateGoal();
  const goal = data.goals.find((item) => item.id === goalId);

  if (!goal) {
    return <GoalNotFound />;
  }

  return (
    <GoalFormPage title="Edit goal">
      <GoalFormProvider initialValues={goalToFormValues(goal)}>
        <GoalForm
          isPending={updateGoal.isPending}
          hasSaveError={updateGoal.isError}
          onSubmit={(values) =>
            updateGoal.mutate(
              { goalId, input: toGoalInput(values) },
              { onSuccess: () => navigate({ to: '/goals/$goalId', params: { goalId } }) }
            )
          }
        />
      </GoalFormProvider>
    </GoalFormPage>
  );
}
