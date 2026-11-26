import { Link } from '@tanstack/react-router';
import type { FormEvent } from 'react';

import { GoalAccountFields } from '@/components/goals/GoalAccountFields';
import { GoalBasicsFields } from '@/components/goals/GoalBasicsFields';
import { GoalScheduleFields } from '@/components/goals/GoalScheduleFields';
import { Button, buttonVariants } from '@/components/ui/button';
import { FieldError, FieldSeparator } from '@/components/ui/field';
import { useGoalFormContext } from '@/contexts/goal-form-context';
import { type GoalFormValues, validateGoalForm } from '@/lib/goal-form';

interface GoalFormProps {
  isPending: boolean;
  hasSaveError: boolean;
  onSubmit: (values: GoalFormValues) => void;
}

export function GoalForm({ isPending, hasSaveError, onSubmit }: GoalFormProps) {
  const { values, setErrors } = useGoalFormContext();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateGoalForm(values);
    if (Object.keys(errors).length > 0) {
      setErrors(errors);
      return;
    }

    onSubmit(values);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <GoalBasicsFields />
      {values.isRecurring && (
        <>
          <FieldSeparator />
          <GoalScheduleFields />
        </>
      )}
      <FieldSeparator />
      <GoalAccountFields />
      {hasSaveError && <FieldError>Couldn't save this goal. Try again.</FieldError>}
      <div className="flex justify-end gap-2">
        <Link to="/goals" className={buttonVariants({ variant: 'outline' })}>
          Cancel
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving…' : 'Save goal'}
        </Button>
      </div>
    </form>
  );
}
