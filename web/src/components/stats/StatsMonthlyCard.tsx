import { MonthlyChart } from '@/components/stats/MonthlyChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStatsContext } from '@/contexts/stats-context';
import { formatCurrency } from '@/lib/formatters';
import { getMonthName } from '@/lib/stats';

export function StatsMonthlyCard() {
  const { year, monthTotals, monthlyStats } = useStatsContext();
  const metrics = [
    ['Average', formatCurrency(monthlyStats.average), null],
    ['Median', formatCurrency(monthlyStats.median), null],
    [
      'Best',
      monthlyStats.best ? formatCurrency(monthlyStats.best.total) : '—',
      monthlyStats.best && getMonthName(monthlyStats.best.month),
    ],
    [
      'Weakest',
      monthlyStats.weakest ? formatCurrency(monthlyStats.weakest.total) : '—',
      monthlyStats.weakest && getMonthName(monthlyStats.weakest.month),
    ],
  ] as const;

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>Monthly savings in {year}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {metrics.map(([label, value, month]) => (
            <div key={label} className="min-w-0 rounded-md bg-muted/50 p-2">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm font-medium tabular-nums">{value}</dd>
              {month && <dd className="truncate text-xs text-muted-foreground">{month}</dd>}
            </div>
          ))}
        </dl>
        <Tabs defaultValue="chart">
          <TabsList>
            <TabsTrigger value="chart">Chart</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
          </TabsList>
          <TabsContent value="chart">
            <MonthlyChart monthTotals={monthTotals} />
          </TabsContent>
          <TabsContent value="table">
            <table className="w-full text-sm tabular-nums">
              <tbody>
                {monthTotals.map((total, month) => (
                  <tr key={month} className="border-b border-border last:border-0">
                    <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">
                      {getMonthName(month)}
                    </th>
                    <td className="py-1.5 text-right">{formatCurrency(total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
