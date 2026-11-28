import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useHomeContext } from '@/contexts/home-context';
import { goalFilterLabels } from '@/lib/goals';
import type { GoalDisplayFilter } from '@/types/app-data';

const views: GoalDisplayFilter[] = ['week', 'month', 'year', 'one-time'];

export function ViewFilterTabs() {
  const { selectedView, selectView } = useHomeContext();

  return (
    <Tabs value={selectedView} onValueChange={(view: GoalDisplayFilter) => selectView(view)}>
      <TabsList className="w-full sm:w-fit">
        {views.map((view) => (
          <TabsTrigger key={view} value={view}>
            {goalFilterLabels[view]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
