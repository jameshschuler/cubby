import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStatsContext } from '@/contexts/stats-context';
import { formatCurrency } from '@/lib/formatters';
import { accountTypeLabels, categoryLabels, getGoalScheduleLabel } from '@/lib/goals';

export function StatsGoalDetails() {
  const { selectedGoal } = useStatsContext();

  if (!selectedGoal) {
    return null;
  }

  const details = [
    ['Target', formatCurrency(selectedGoal.targetAmount)],
    ['Schedule', getGoalScheduleLabel(selectedGoal)],
    ['Institution', selectedGoal.origin],
    ['Account type', selectedGoal.accountType && accountTypeLabels[selectedGoal.accountType]],
    ['Category', selectedGoal.category && categoryLabels[selectedGoal.category]],
  ].filter((detail): detail is [string, string] => Boolean(detail[1]));

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2 className="truncate">{selectedGoal.name}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-5">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
