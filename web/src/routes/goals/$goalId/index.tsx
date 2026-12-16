import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { GoalDetailScreen } from '@/components/goals/GoalDetailScreen';
import { GoalNotFound } from '@/components/goals/GoalNotFound';
import { appDataQuery } from '@/lib/queries';

export const Route = createFileRoute('/goals/$goalId/')({
  component: GoalPage,
});

function GoalPage() {
  const { goalId } = Route.useParams();
  const { data } = useSuspenseQuery(appDataQuery);
  const goal = data.goals.find((item) => item.id === goalId);

  return goal ? <GoalDetailScreen goal={goal} /> : <GoalNotFound />;
}
