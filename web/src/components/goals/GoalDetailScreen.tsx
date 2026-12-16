import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

import { GoalHistoryCard } from '@/components/goals/GoalHistoryCard';
import { GoalPageHeader } from '@/components/goals/GoalPageHeader';
import { GoalDetailList } from '@/components/shared/GoalDetailList';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency } from '@/lib/formatters';
import { getGoalDetails } from '@/lib/goals';
import { appDataQuery } from '@/lib/queries';
import { getStatsEvents, getTotal } from '@/lib/stats';
import type { Goal } from '@/types/app-data';

export function GoalDetailScreen({ goal }: { goal: Goal }) {
  const { data } = useSuspenseQuery(appDataQuery);
  const events = getStatsEvents(data, goal.id);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <GoalPageHeader title={goal.name}>
        <Link
          to="/goals/$goalId/edit"
          params={{ goalId: goal.id }}
          className={buttonVariants({ variant: 'outline' })}
        >
          Edit
        </Link>
      </GoalPageHeader>
      <Card size="sm">
        <CardContent>
          <GoalDetailList
            details={[['Total saved', formatCurrency(getTotal(events))], ...getGoalDetails(goal)]}
          />
        </CardContent>
      </Card>
      <GoalHistoryCard events={events} />
    </div>
  );
}
