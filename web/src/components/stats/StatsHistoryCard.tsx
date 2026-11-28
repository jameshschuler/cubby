import { useSuspenseQuery } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStatsContext } from '@/contexts/stats-context';
import { formatCurrency } from '@/lib/formatters';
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
            <li
              key={event.id}
              className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0"
            >
              <div className="flex min-w-0 flex-col">
                {selection === 'all' && (
                  <span className="truncate text-sm font-medium">
                    {getGoalName(data, event.goalId)}
                  </span>
                )}
                <span className="text-xs text-muted-foreground">
                  {new Date(event.eventDate).toLocaleDateString(undefined, {
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {event.source === 'automatic' && <Badge variant="secondary">Scheduled</Badge>}
                <span className="text-sm tabular-nums">{formatCurrency(event.amount)}</span>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
