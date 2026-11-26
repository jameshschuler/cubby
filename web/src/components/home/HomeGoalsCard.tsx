import { GoalProgressItem } from '@/components/home/GoalProgressItem';
import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHomeContext } from '@/contexts/home-context';
import { goalFilterLabels } from '@/lib/goals';

export function HomeGoalsCard() {
  const { selectedView, goalRows } = useHomeContext();

  if (goalRows.length === 0) {
    const viewName = goalFilterLabels[selectedView].toLowerCase();
    return (
      <FirstRunOnboardingCard
        title={`No ${viewName} goals yet`}
        body={
          selectedView === 'one-time'
            ? 'Add a one-time goal to track a single finish line alongside your recurring accounts.'
            : `Add a ${viewName} goal to start tracking progress, targets, and scheduled contributions in this view.`
        }
        buttonLabel="Add goal"
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Goals</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {goalRows.map((row) => (
            <GoalProgressItem key={row.goal.id} {...row} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
