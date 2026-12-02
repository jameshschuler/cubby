import { GoalProgressItem } from '@/components/home/GoalProgressItem';
import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHomeContext } from '@/contexts/home-context';
import { goalFilterLabels, groupByInstitution } from '@/lib/goals';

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
        <div className="flex flex-col gap-4">
          {groupByInstitution(goalRows, (row) => row.goal.institution).map((group) => (
            <section key={group.key} className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">{group.label}</h3>
              <ul className="flex flex-col gap-2">
                {group.items.map((row) => (
                  <GoalProgressItem key={row.goal.id} {...row} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
