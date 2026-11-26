import { getTargetStatusClass } from '@/components/home/home-styles';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useHomeContext } from '@/contexts/home-context';
import { formatCurrency, formatPercent } from '@/lib/formatters';

export function HomeSummaryCard() {
  const { selectedView, totalSaved, targetSavedAmount, savingsRate, savingsTargetLabel } =
    useHomeContext();
  const statusClass = getTargetStatusClass(totalSaved, targetSavedAmount);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{selectedView === 'one-time' ? 'One-time summary' : 'Summary'}</CardTitle>
        {savingsTargetLabel && <CardDescription>{savingsTargetLabel}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-2xl font-medium tabular-nums">{formatCurrency(totalSaved)}</p>
        <div className="flex flex-wrap gap-2">
          {targetSavedAmount > 0 && (
            <Badge variant="outline" className="tabular-nums">
              Saved
              <span className={statusClass}>{formatCurrency(totalSaved)}</span>
              <span className="text-muted-foreground">/ {formatCurrency(targetSavedAmount)}</span>
            </Badge>
          )}
          {savingsRate !== null && (
            <Badge variant="outline" className="tabular-nums">
              Savings rate
              <span className={statusClass}>{formatPercent(savingsRate)}</span>
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
