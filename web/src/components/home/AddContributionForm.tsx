import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useHomeContext } from '@/contexts/home-context';
import { useAddProgress } from '@/hooks/useAppDataMutations';
import { parsePositiveAmount } from '@/lib/amount-input';

export function AddContributionForm({ goalId }: { goalId: string }) {
  const { selectedView, anchorDate, stopAdding } = useHomeContext();
  const addProgress = useAddProgress();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      setError('Enter an amount greater than 0.');
      return;
    }

    addProgress.mutate(
      { goalId, amount: parsedAmount, view: selectedView, anchorDate },
      {
        onSuccess: stopAdding,
        onError: () => setError("Couldn't add this contribution. Try again."),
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
