import { GoalDetailList } from '@/components/shared/GoalDetailList';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useStatsContext } from '@/contexts/stats-context';
import { getGoalDetails } from '@/lib/goals';

export function StatsGoalDetails() {
  const { selectedGoal } = useStatsContext();

  if (!selectedGoal) {
    return null;
  }

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2 className="truncate">{selectedGoal.name}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <GoalDetailList details={getGoalDetails(selectedGoal)} />
      </CardContent>
    </Card>
  );
}
