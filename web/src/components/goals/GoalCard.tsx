import { Link } from '@tanstack/react-router';
import { Pencil } from 'lucide-react';

import { DeleteGoalDialog } from '@/components/goals/DeleteGoalDialog';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { formatCurrency, formatUpdatedDate } from '@/lib/formatters';
import { getGoalScheduleLabel, getGoalTags } from '@/lib/goals';
import type { Goal } from '@/types/app-data';

export function GoalCard({ goal }: { goal: Goal }) {
  const tags = getGoalTags(goal);

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="truncate font-medium">{goal.name}</h2>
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
        <div className="flex shrink-0 gap-1">
          <Link
            to="/goals/$goalId"
            params={{ goalId: goal.id }}
            aria-label={`Edit ${goal.name}`}
            className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          >
            <Pencil />
          </Link>
          <DeleteGoalDialog goal={goal} />
        </div>
      </div>
      <p className="text-sm tabular-nums">
        <span className="font-medium">{formatCurrency(goal.targetAmount)}</span>{' '}
        <span className="text-muted-foreground">target</span>
      </p>
      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{getGoalScheduleLabel(goal)}</span>
        <span className="whitespace-nowrap">Updated {formatUpdatedDate(goal.updatedAt)}</span>
      </div>
    </li>
  );
}
