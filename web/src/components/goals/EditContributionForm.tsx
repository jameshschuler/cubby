import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useDeleteProgress, useUpdateProgress } from '@/hooks/useAppDataMutations';
import { parseNonNegativeAmount, parsePositiveAmount, toAmountInputText } from '@/lib/amount-input';
import type { ProgressEvent } from '@/types/app-data';

interface EditContributionFormProps {
  event: ProgressEvent;
  onDone: () => void;
}

export function EditContributionForm({ event, onDone }: EditContributionFormProps) {
  const updateProgress = useUpdateProgress();
  const deleteProgress = useDeleteProgress();
  const [amount, setAmount] = useState(() => toAmountInputText(event.amount));
  const [error, setError] = useState<string | null>(null);
  const isPending = updateProgress.isPending || deleteProgress.isPending;
  const isScheduled = event.source === 'automatic';

  const handleSubmit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const parsedAmount = isScheduled ? parseNonNegativeAmount(amount) : parsePositiveAmount(amount);
    if (parsedAmount === null) {
      setError(isScheduled ? 'Enter an amount of 0 or more.' : 'Enter an amount greater than 0.');
      return;
    }

    updateProgress.mutate(
      { eventId: event.id, amount: parsedAmount },
      { onSuccess: onDone, onError: () => setError("Couldn't save this amount. Try again.") }
    );
  };

  const handleDelete = () =>
    deleteProgress.mutate(event.id, {
      onSuccess: onDone,
      onError: () => setError("Couldn't delete this contribution. Try again."),
    });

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
          onChange={(changeEvent) => {
            setAmount(changeEvent.target.value);
            setError(null);
          }}
          onFocus={(focusEvent) => focusEvent.target.select()}
        />
        {isScheduled && (
          <FieldDescription>
            Scheduled contributions can't be deleted. Set it to $0 if it didn't happen.
          </FieldDescription>
        )}
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <div className="flex gap-2">
        {!isScheduled && (
          <Button type="button" variant="destructive" disabled={isPending} onClick={handleDelete}>
            {deleteProgress.isPending ? 'Deleting…' : 'Delete'}
          </Button>
        )}
        <Button type="button" variant="outline" className="ml-auto" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {updateProgress.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  );
}
