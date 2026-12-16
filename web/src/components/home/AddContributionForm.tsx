import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useHomeContext } from '@/contexts/home-context';
import { useAddProgress } from '@/hooks/useAppDataMutations';
import { parsePositiveAmount } from '@/lib/amount-input';
import { formatCurrency } from '@/lib/formatters';
import { getRemainingAmount } from '@/lib/goals';

export function AddContributionForm() {
  const { addingRow, selectedView, anchorDate, stopAdding } = useHomeContext();
  const addProgress = useAddProgress();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Fixed when the form opens, so it doesn't change while the dialog closes after a save.
  const [{ goal, progress }] = useState(() => addingRow!);
  const remaining = getRemainingAmount(progress, goal.targetAmount);

  const add = (contribution: number) =>
    addProgress.mutate(
      { goalId: goal.id, amount: contribution, view: selectedView, anchorDate },
      {
        onSuccess: stopAdding,
        onError: () => setError("Couldn't add this contribution. Try again."),
      }
    );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      setError('Enter an amount greater than 0.');
      return;
    }
    add(parsedAmount);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <Field data-invalid={error !== null}>
        <FieldLabel htmlFor="contribution-amount">Amount</FieldLabel>
        <Input
          id="contribution-amount"
          inputMode="decimal"
          autoFocus
          placeholder="$0"
          value={amount}
          aria-invalid={error !== null}
          onChange={(event) => {
            setAmount(event.target.value);
            setError(null);
          }}
        />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      {remaining > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-muted/50 p-3">
          <p className="min-w-0 text-sm text-muted-foreground">
            <span className="font-medium whitespace-nowrap text-foreground tabular-nums">
              {formatCurrency(remaining)}
            </span>{' '}
            left to reach the target
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={addProgress.isPending}
            onClick={() => add(remaining)}
          >
            Mark as completed
          </Button>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={stopAdding}>
          Cancel
        </Button>
        <Button type="submit" disabled={addProgress.isPending}>
          {addProgress.isPending ? 'Adding…' : 'Add'}
        </Button>
      </div>
    </form>
  );
}
