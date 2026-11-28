import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStatsContext } from '@/contexts/stats-context';
import { formatCurrency } from '@/lib/formatters';

export function StatsYearsCard() {
  const { yearTotals, year, selectYear } = useStatsContext();

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>By year</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {yearTotals.map((entry) => (
            <li key={entry.year}>
              <Button
                variant="ghost"
                aria-pressed={entry.year === year}
                aria-label={`${entry.year}, ${formatCurrency(entry.total)}`}
                onClick={() => selectYear(entry.year)}
                className="w-full justify-between tabular-nums aria-pressed:bg-muted aria-pressed:font-medium"
              >
                <span>{entry.year}</span>
                <span>{formatCurrency(entry.total)}</span>
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
