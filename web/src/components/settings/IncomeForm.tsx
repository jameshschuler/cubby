import { useSuspenseQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useUpdateSettings } from '@/hooks/useAppDataMutations';
import { parseNonNegativeAmount, toAmountInputText } from '@/lib/amount-input';
import { getIncomeAmountForView } from '@/lib/calculations';
import { formatCurrency } from '@/lib/formatters';
import { appDataQuery } from '@/lib/queries';
import type { IncomeFrequency } from '@/types/app-data';

export function IncomeForm({ onDone }: { onDone: () => void }) {
  const { settings } = useSuspenseQuery(appDataQuery).data;
  const updateSettings = useUpdateSettings();
  const [amount, setAmount] = useState(
    settings.incomeAmount > 0 ? toAmountInputText(settings.incomeAmount) : ''
  );
  const [frequency, setFrequency] = useState<IncomeFrequency>(settings.incomeFrequency);
  const [error, setError] = useState<string | null>(null);
  const parsedAmount = parseNonNegativeAmount(amount);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (parsedAmount === null) {
      setError('Enter an income of 0 or more.');
      return;
    }

    updateSettings.mutate(
      { incomeAmount: parsedAmount, incomeFrequency: frequency },
      { onSuccess: onDone, onError: () => setError("Couldn't save your income. Try again.") }
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field data-invalid={error !== null}>
        <FieldLabel htmlFor="income-amount">Amount</FieldLabel>
        <Input
          id="income-amount"
          inputMode="decimal"
          placeholder="$5,000"
          value={amount}
          aria-invalid={error !== null}
          onChange={(event) => {
            setAmount(event.target.value);
            setError(null);
          }}
        />
        <FieldError>{error}</FieldError>
      </Field>
      <FieldSet>
        <FieldLegend variant="label">Paid</FieldLegend>
        <ToggleGroup
          variant="outline"
          value={[frequency]}
          onValueChange={([value]) => value && setFrequency(value as IncomeFrequency)}
        >
          <ToggleGroupItem value="monthly">Monthly</ToggleGroupItem>
          <ToggleGroupItem value="yearly">Yearly</ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      {parsedAmount !== null && parsedAmount > 0 && (
        <p className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground tabular-nums">
          {formatCurrency(getIncomeAmountForView(parsedAmount, frequency, 'month'))} a month ·{' '}
          {formatCurrency(getIncomeAmountForView(parsedAmount, frequency, 'year'))} a year
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={updateSettings.isPending}>
          {updateSettings.isPending ? 'Saving…' : 'Save income'}
        </Button>
      </div>
    </form>
  );
}
