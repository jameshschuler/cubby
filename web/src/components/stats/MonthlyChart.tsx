import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatCompactCurrency, formatCurrency } from '@/lib/formatters';
import { getMonthName } from '@/lib/stats';

const chartConfig = {
  total: { label: 'Saved', color: 'var(--chart-1)' },
} satisfies ChartConfig;

export function MonthlyChart({ monthTotals }: { monthTotals: number[] }) {
  const data = monthTotals.map((total, month) => ({ month: getMonthName(month, 'short'), total }));

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-56 w-full [&_g:focus:not(:focus-visible)]:outline-none"
    >
      <BarChart data={data} margin={{ left: 4, right: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} interval={0} fontSize={11} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(value: number) => formatCompactCurrency(value)}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideIndicator
              formatter={(value) => formatCurrency(Number(value))}
            />
          }
        />
        <Bar dataKey="total" fill="var(--color-total)" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ChartContainer>
  );
}
