import { useSuspenseQuery } from '@tanstack/react-query';

import { GoalCard } from '@/components/goals/GoalCard';
import { GoalsHeader } from '@/components/goals/GoalsHeader';
import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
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
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </ul>
      )}
    </div>
  );
}
