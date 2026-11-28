import { HomeGoalsCard } from '@/components/home/HomeGoalsCard';
import { HomeHeader } from '@/components/home/HomeHeader';
import { HomeSummaryCard } from '@/components/home/HomeSummaryCard';
import { PeriodNavigator } from '@/components/home/PeriodNavigator';
import { UpdateContributionDialog } from '@/components/home/UpdateContributionDialog';
import { ViewFilterTabs } from '@/components/home/ViewFilterTabs';
import { FirstRunOnboardingCard } from '@/components/onboarding/FirstRunOnboardingCard';
import { useHomeContext } from '@/contexts/home-context';

export function HomeScreen() {
  const { showOnboarding } = useHomeContext();

  return (
    <div className="flex flex-col gap-4">
      <HomeHeader />
      <ViewFilterTabs />
      <PeriodNavigator />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-start">
        <HomeSummaryCard />
        {showOnboarding ? <FirstRunOnboardingCard /> : <HomeGoalsCard />}
      </div>
      <UpdateContributionDialog />
    </div>
  );
}
