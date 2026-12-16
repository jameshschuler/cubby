import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { ProgressEvent } from '@/types/app-data';

interface ContributionRowProps {
  event: ProgressEvent;
  goalName?: string;
  onEdit?: () => void;
}

export function ContributionRow({ event, goalName, onEdit }: ContributionRowProps) {
  const date = formatDate(event.eventDate);
  const content = (
    <>
      <div className="flex min-w-0 flex-col">
        {goalName && <span className="truncate text-sm font-medium">{goalName}</span>}
        <span className={cn('text-muted-foreground', goalName ? 'text-xs' : 'text-sm')}>
          {date}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {event.source === 'automatic' && <Badge variant="secondary">Scheduled</Badge>}
        <span className="text-sm tabular-nums">{formatCurrency(event.amount)}</span>
      </div>
    </>
  );
  const rowClass = 'flex w-full items-center justify-between gap-3 py-2 text-left';

  return (
    <li className="border-b border-border last:border-0">
      {onEdit ? (
        <button
          type="button"
          aria-label={`Edit ${formatCurrency(event.amount)} contribution on ${date}`}
          className={cn(
            rowClass,
            '-mx-2 w-[calc(100%+1rem)] rounded-md px-2 transition-colors hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none'
          )}
          onClick={onEdit}
        >
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}
