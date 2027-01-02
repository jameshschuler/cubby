import { Link } from '@tanstack/react-router';
import { Pencil } from 'lucide-react';

import { DeleteGoalDialog } from '@/components/goals/DeleteGoalDialog';
import { GoalLink } from '@/components/shared/GoalLink';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { getGoalScheduleLabel, getAccountTypeTag } from '@/lib/goals';
import type { Goal } from '@/types/app-data';

export function GoalCard({ goal }: { goal: Goal }) {
  const accountTypeTag = getAccountTypeTag(goal, goal.name);

  return (
    <li className="relative flex flex-col gap-2 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-muted/50">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="truncate font-medium">
            <GoalLink goal={goal} />
          </h3>
          {(accountTypeTag || goal.endedAt) && (
            <div className="flex flex-wrap gap-1">
              {accountTypeTag && <Badge variant="secondary">{accountTypeTag}</Badge>}
              {goal.endedAt && <Badge variant="outline">Ended</Badge>}
            </div>
          )}
        </div>
        <div className="relative flex shrink-0 gap-1">
          <Link
            to="/goals/$goalId/edit"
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
        <span className="whitespace-nowrap">Updated {formatDate(goal.updatedAt)}</span>
      </div>
    </li>
  );
}
