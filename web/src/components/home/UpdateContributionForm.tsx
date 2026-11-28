import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useHomeContext } from '@/contexts/home-context';
import { useReplaceGoalProgress } from '@/hooks/useAppDataMutations';
import { parseNonNegativeAmount, toAmountInputText } from '@/lib/amount-input';

export function UpdateContributionForm({ goalId, progress }: { goalId: string; progress: number }) {
  const { selectedView, anchorDate, stopEditing } = useHomeContext();
  const replaceGoalProgress = useReplaceGoalProgress();
  const [amount, setAmount] = useState(() => toAmountInputText(progress));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedAmount = parseNonNegativeAmount(amount);
    if (parsedAmount === null) {
      setError('Enter an amount of 0 or more.');
      return;
    }

    replaceGoalProgress.mutate(
      { goalId, amount: parsedAmount, view: selectedView, anchorDate },
      {
        onSuccess: stopEditing,
        onError: () => setError("Couldn't save this amount. Try again."),
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <Field data-invalid={error !== null}>
        <FieldLabel htmlFor="contribution-amount">Amount</FieldLabel>
        <Input
          id="contribution-amount"
          inputMode="decimal"
          autoFocus
          value={amount}
          aria-invalid={error !== null}
          onChange={(event) => {
            setAmount(event.target.value);
            setError(null);
          }}
          onFocus={(event) => event.target.select()}
        />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={stopEditing}>
          Cancel
        </Button>
        <Button type="submit" disabled={replaceGoalProgress.isPending}>
          {replaceGoalProgress.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  );
}
