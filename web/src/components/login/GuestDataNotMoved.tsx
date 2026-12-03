import { Button } from '@/components/ui/button';

interface GuestDataNotMovedProps {
  reason: string;
  isPending: boolean;
  onRetry: () => void;
  onSkip: () => void;
}

export function GuestDataNotMoved({ reason, isPending, onRetry, onSkip }: GuestDataNotMovedProps) {
  return (
    <div className="flex flex-col gap-4">
      <p role="alert" className="text-sm text-destructive">
        You're logged in, but your guest goals didn't move: {reason}
      </p>
      <Button disabled={isPending} onClick={onRetry}>
        {isPending ? 'Moving goals…' : 'Try again'}
      </Button>
      <Button variant="ghost" disabled={isPending} onClick={onSkip}>
        Skip
      </Button>
    </div>
  );
}
