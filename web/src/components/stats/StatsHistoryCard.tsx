import { useSuspenseQuery } from '@tanstack/react-query';

import { ContributionRow } from '@/components/shared/ContributionRow';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStatsContext } from '@/contexts/stats-context';
import { appDataQuery } from '@/lib/queries';
import { getGoalName } from '@/lib/stats';

const VISIBLE_EVENTS = 10;

export function StatsHistoryCard() {
  const { data } = useSuspenseQuery(appDataQuery);
  const { selection, year, yearEvents } = useStatsContext();

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>Recent contributions in {year}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col">
          {yearEvents.slice(0, VISIBLE_EVENTS).map((event) => (
            <ContributionRow
              key={event.id}
              event={event}
              goalName={selection === 'all' ? getGoalName(data, event.goalId) : undefined}
            />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
