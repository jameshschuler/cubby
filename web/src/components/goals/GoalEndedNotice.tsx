import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field';
import { useResumeGoal } from '@/hooks/useAppDataMutations';
import { getGoalEndedLabel } from '@/lib/goals';
import type { Goal } from '@/types/app-data';

export function GoalEndedNotice({ goal }: { goal: Goal }) {
  const resumeGoal = useResumeGoal();
  const label = getGoalEndedLabel(goal);

  if (!label) {
    return null;
  }

  return (
    <Card size="sm" className="bg-muted/50">
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-muted-foreground">{label}</p>
          <Button
            variant="outline"
            size="sm"
            disabled={resumeGoal.isPending}
            onClick={() => resumeGoal.mutate(goal.id)}
          >
            Resume
          </Button>
        </div>
        {resumeGoal.isError && <FieldError>Couldn't resume this goal. Try again.</FieldError>}
      </CardContent>
    </Card>
  );
}
