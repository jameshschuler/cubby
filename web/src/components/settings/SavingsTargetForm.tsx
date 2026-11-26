import { useSuspenseQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useUpdateSettings } from '@/hooks/useAppDataMutations';
import { parseNonNegativeAmount, toAmountInputText } from '@/lib/amount-input';
import { appDataQuery } from '@/lib/queries';
import { parseSavingsRate } from '@/lib/settings';
import type { SavingsTargetMode, UserSettings } from '@/types/app-data';

export function SavingsTargetForm({ onDone }: { onDone: () => void }) {
  const { settings } = useSuspenseQuery(appDataQuery).data;
  const updateSettings = useUpdateSettings();
  const [mode, setMode] = useState<SavingsTargetMode>(settings.savingsTargetMode);
  const [ratePercent, setRatePercent] = useState(
    toAmountInputText(settings.targetSavingsRate * 100)
  );
  const [yearlyGoal, setYearlyGoal] = useState(
    settings.yearlySavingsGoalAmount > 0 ? toAmountInputText(settings.yearlySavingsGoalAmount) : ''
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    let changes: Partial<UserSettings>;

    if (mode === 'rate') {
      const rate = parseSavingsRate(ratePercent);
      if (rate === null) {
        setError('Use a savings rate between 0 and 100.');
        return;
      }
      changes = { savingsTargetMode: mode, targetSavingsRate: rate };
    } else {
      const amount = parseNonNegativeAmount(yearlyGoal);
      if (amount === null) {
        setError('Enter a yearly savings goal of 0 or more.');
        return;
      }
      changes = { savingsTargetMode: mode, yearlySavingsGoalAmount: amount };
    }

    updateSettings.mutate(changes, {
      onSuccess: onDone,
      onError: () => setError("Couldn't save your target. Try again."),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldSet>
        <FieldLegend variant="label">Target type</FieldLegend>
        <ToggleGroup
          variant="outline"
          value={[mode]}
          onValueChange={([value]) => {
            if (value) {
              setMode(value as SavingsTargetMode);
              setError(null);
            }
          }}
        >
          <ToggleGroupItem value="rate">Savings rate</ToggleGroupItem>
          <ToggleGroupItem value="yearly-goal">Yearly goal</ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      <Field data-invalid={error !== null}>
        {mode === 'rate' ? (
          <>
            <FieldLabel htmlFor="savings-rate">Percent of income</FieldLabel>
            <Input
              id="savings-rate"
              inputMode="decimal"
              value={ratePercent}
              aria-invalid={error !== null}
              onChange={(event) => {
                setRatePercent(event.target.value);
                setError(null);
              }}
            />
          </>
        ) : (
          <>
            <FieldLabel htmlFor="yearly-goal">Yearly savings goal</FieldLabel>
            <Input
              id="yearly-goal"
              inputMode="decimal"
              placeholder="$12,000"
              value={yearlyGoal}
              aria-invalid={error !== null}
              onChange={(event) => {
                setYearlyGoal(event.target.value);
                setError(null);
              }}
            />
          </>
        )}
        <FieldError>{error}</FieldError>
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={updateSettings.isPending}>
          {updateSettings.isPending ? 'Saving…' : 'Save target'}
        </Button>
      </div>
    </form>
  );
}
