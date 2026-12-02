import { useSuspenseQuery } from '@tanstack/react-query';

import { GoalCard } from '@/components/goals/GoalCard';
import { GoalsHeader } from '@/components/goals/GoalsHeader';
import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
import { groupByInstitution } from '@/lib/goals';
import { shouldShowOnboarding } from '@/lib/onboarding';
import { appDataQuery } from '@/lib/queries';

const noGoalsCopy = {
  title: 'No goals yet',
  body: 'Create your first account goal to start tracking progress, targets, and contribution history in one place.',
  buttonLabel: 'Add goal',
};

export function GoalsScreen() {
  const { data } = useSuspenseQuery(appDataQuery);

  return (
    <div className="flex flex-col gap-4">
      <GoalsHeader />
      {data.goals.length === 0 ? (
        <FirstRunOnboardingCard {...(shouldShowOnboarding(data) ? {} : noGoalsCopy)} />
      ) : (
        <div className="flex flex-col gap-6">
          {groupByInstitution(data.goals, (goal) => goal.institution).map((group) => (
            <section key={group.key} className="flex flex-col gap-2">
              <h2 className="text-sm font-medium text-muted-foreground">{group.label}</h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {group.items.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
