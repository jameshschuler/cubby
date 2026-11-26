import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useHomeContext } from '@/contexts/home-context';
import { useReplaceGoalProgress } from '@/hooks/useAppDataMutations';
import { parseAmountInput, toAmountInputText } from '@/lib/amount-input';

export function UpdateContributionForm({ goalId, progress }: { goalId: string; progress: number }) {
  const { selectedView, anchorDate, stopEditing } = useHomeContext();
  const replaceGoalProgress = useReplaceGoalProgress();
  const [amount, setAmount] = useState(() => toAmountInputText(progress));
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedAmount = parseAmountInput(amount);
    if (!amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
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
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={replaceGoalProgress.isPending}>
          {replaceGoalProgress.isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  );
}
