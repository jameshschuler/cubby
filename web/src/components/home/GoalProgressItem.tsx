import { Plus } from 'lucide-react';

import { getProgressIndicatorClass } from '@/components/home/home-styles';
import { GoalLink } from '@/components/shared/GoalLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { type GoalProgressRow, useHomeContext } from '@/contexts/home-context';
import { formatCurrency } from '@/lib/formatters';
import {
  getGoalScheduleLabel,
  getAccountTypeTag,
  getProgressPercent,
  getProgressStatus,
} from '@/lib/goals';
import { cn } from '@/lib/utils';

export function GoalProgressItem({ goal, progress }: GoalProgressRow) {
  const { startAdding } = useHomeContext();
  const accountTypeTag = getAccountTypeTag(goal, goal.name);
  const percent = getProgressPercent(progress, goal.targetAmount);

  return (
    <li className="relative flex flex-col gap-2 rounded-lg bg-muted/50 p-3 hover:ring-1 hover:ring-border">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h4 className="truncate font-medium">
            <GoalLink goal={goal} />
          </h4>
          {accountTypeTag && <Badge variant="secondary">{accountTypeTag}</Badge>}
        </div>
        <Button
          variant="outline"
          size="icon-sm"
          className="relative"
          aria-label={`Add contribution to ${goal.name}`}
          onClick={() => startAdding(goal.id)}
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
        aria-label={`${goal.name} progress`}
        className={cn('pointer-events-none', getProgressIndicatorClass(percent))}
      />
      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="whitespace-nowrap">{getProgressStatus(percent)}</span>
        <span className="truncate">{getGoalScheduleLabel(goal)}</span>
      </div>
    </li>
  );
}
