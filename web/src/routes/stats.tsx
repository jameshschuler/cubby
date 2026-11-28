import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
import { StatsScreen } from '@/components/stats/StatsScreen';
import { StatsProvider } from '@/contexts/stats-context';
import { appDataQuery } from '@/lib/queries';

export const Route = createFileRoute('/stats')({
  component: StatsPage,
});

function StatsPage() {
  const { data } = useSuspenseQuery(appDataQuery);
  const hasStats = data.goals.length > 0 || data.progressEvents.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">Stats</h1>
      {hasStats ? (
        <StatsProvider>
          <StatsScreen />
        </StatsProvider>
      ) : (
        <FirstRunOnboardingCard
          title="No stats yet"
          body="Create a goal and log progress to see yearly totals, monthly trends, and your savings rate."
          buttonLabel="Add goal"
        />
      )}
    </div>
  );
}
