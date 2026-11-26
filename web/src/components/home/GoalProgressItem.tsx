import { Plus } from 'lucide-react';

import { getProgressIndicatorClass } from '@/components/home/home-styles';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { type GoalProgressRow, useHomeContext } from '@/contexts/home-context';
import { formatCurrency } from '@/lib/formatters';
import {
  getGoalScheduleLabel,
  getGoalTags,
  getProgressPercent,
  getProgressStatus,
} from '@/lib/goals';

export function GoalProgressItem({ goal, progress }: GoalProgressRow) {
  const { startEditing } = useHomeContext();
  const name = goal.nickname || goal.name;
  const tags = getGoalTags(goal);
  const percent = getProgressPercent(progress, goal.targetAmount);

  return (
    <li className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="truncate font-medium">{name}</h3>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`Update contribution for ${name}`}
          onClick={() => startEditing(goal.id)}
        >
          <Plus />
        </Button>
      </div>
      <p className="text-sm tabular-nums">
        <span className="font-medium">{formatCurrency(progress)}</span>{' '}
        <span className="text-muted-foreground">of {formatCurrency(goal.targetAmount)}</span>
      </p>
      <Progress
        value={Math.min(percent, 100)}
        aria-label={`${name} progress`}
        className={getProgressIndicatorClass(percent)}
      />
      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="whitespace-nowrap">{getProgressStatus(percent)}</span>
        <span className="truncate">{getGoalScheduleLabel(goal)}</span>
      </div>
    </li>
  );
}
