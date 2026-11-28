import { StatTile } from '@/components/stats/StatTile';
import { Progress } from '@/components/ui/progress';
import { useStatsContext } from '@/contexts/stats-context';
import { formatCurrency, formatPercent } from '@/lib/formatters';

export function StatsSummary() {
  const {
    allTimeTotal,
    year,
    yearTotal,
    overallYearSaved,
    overallYearIncome,
    overallYearRate,
    yearTarget,
    savingsTargetMode,
    isYearInProgress,
  } = useStatsContext();
  const soFar = isYearInProgress ? ' so far' : '';

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile label="All-time savings" value={formatCurrency(allTimeTotal)} />
      {year !== null && <StatTile label={`Saved in ${year}`} value={formatCurrency(yearTotal)} />}
      {year !== null && overallYearRate !== null && overallYearIncome !== null && (
        <StatTile label={`Savings rate in ${year}${soFar}`} value={formatPercent(overallYearRate)}>
          <p className="text-xs text-muted-foreground">
            {formatCurrency(overallYearSaved)} saved of {formatCurrency(overallYearIncome)} earned
            {soFar}, across all goals
          </p>
        </StatTile>
      )}
      {year !== null && yearTarget > 0 && (
        <StatTile
          label={savingsTargetMode === 'rate' ? 'Savings rate target' : 'Yearly savings goal'}
          value={`${formatCurrency(overallYearSaved)} of ${formatCurrency(yearTarget)}`}
        >
          <Progress
            value={Math.min((overallYearSaved / yearTarget) * 100, 100)}
            aria-label={`Progress toward your ${year} target`}
          />
        </StatTile>
      )}
    </div>
  );
}
