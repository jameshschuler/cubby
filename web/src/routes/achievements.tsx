import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { AchievementCard } from '@/components/achievements/AchievementCard';
import { achievements } from '@/components/achievements/achievement-constants';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getAchievementStatuses } from '@/lib/achievements';
import { appDataQuery } from '@/lib/queries';

export const Route = createFileRoute('/achievements')({
  component: AchievementsPage,
});

function AchievementsPage() {
  const { data } = useSuspenseQuery(appDataQuery);
  const statuses = getAchievementStatuses(data);
  const earnedCount = achievements.filter((achievement) => statuses[achievement.id]).length;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-medium">Achievements</h1>
      <Card size="sm">
        <CardContent className="flex flex-col gap-2">
          <p className="text-sm tabular-nums">
            <span className="font-medium">
              {earnedCount} of {achievements.length}
            </span>{' '}
            <span className="text-muted-foreground">earned</span>
          </p>
          <Progress
            value={(earnedCount / achievements.length) * 100}
            aria-label="Achievements earned"
          />
        </CardContent>
      </Card>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((achievement) => (
          <AchievementCard
            key={achievement.id}
            achievement={achievement}
            earned={statuses[achievement.id]}
          />
        ))}
      </ul>
    </div>
  );
}
