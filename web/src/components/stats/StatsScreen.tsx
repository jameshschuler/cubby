import { StatsFilters } from '@/components/stats/StatsFilters';
import { StatsGoalDetails } from '@/components/stats/StatsGoalDetails';
import { StatsHistoryCard } from '@/components/stats/StatsHistoryCard';
import { StatsMonthlyCard } from '@/components/stats/StatsMonthlyCard';
import { StatsSummary } from '@/components/stats/StatsSummary';
import { StatsYearsCard } from '@/components/stats/StatsYearsCard';
import { useStatsContext } from '@/contexts/stats-context';

export function StatsScreen() {
  const { year, selection } = useStatsContext();

  return (
    <div className="flex flex-col gap-4">
      <StatsFilters />
      <StatsGoalDetails />
      <StatsSummary />
      {year === null ? (
        <p className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
          {selection === 'all'
            ? 'No contributions logged yet.'
            : 'No contributions logged for this goal yet.'}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-start">
            <StatsYearsCard />
            <StatsMonthlyCard />
          </div>
          <StatsHistoryCard />
        </>
      )}
    </div>
  );
}
