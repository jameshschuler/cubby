import { Lock } from 'lucide-react';

import type { AchievementDefinition } from '@/components/achievements/achievement-constants';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AchievementCardProps {
  achievement: AchievementDefinition;
  earned: boolean;
}

export function AchievementCard({ achievement, earned }: AchievementCardProps) {
  const isHidden = Boolean(achievement.hidden && !earned);
  const Icon = isHidden ? Lock : achievement.icon;

  return (
    <li>
      <Card size="sm" className={cn('h-full', !earned && 'bg-muted/50 ring-0')}>
        <CardContent className="flex items-start gap-3">
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-md',
              earned ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            )}
          >
            <Icon className="size-5" aria-hidden />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className={cn('font-medium', !earned && 'text-muted-foreground')}>
              {isHidden ? 'Hidden achievement' : achievement.title}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isHidden ? 'Keep contributing to reveal this one.' : achievement.description}
            </p>
            <div className="flex flex-wrap gap-1">
              <Badge variant={earned ? 'default' : 'outline'}>{earned ? 'Earned' : 'Locked'}</Badge>
              {achievement.tier && <Badge variant="secondary">Tier {achievement.tier}</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>
    </li>
  );
}
