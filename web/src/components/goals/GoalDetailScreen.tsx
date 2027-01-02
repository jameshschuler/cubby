import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

import { GoalHistoryCard } from '@/components/goals/GoalHistoryCard';
import { GoalPageHeader } from '@/components/goals/GoalPageHeader';
import { GoalEndedNotice } from '@/components/goals/GoalEndedNotice';
import { EndGoalDialog } from '@/components/goals/EndGoalDialog';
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
        {!goal.endedAt && <EndGoalDialog goal={goal} />}
      </GoalPageHeader>
      <GoalEndedNotice goal={goal} />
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
