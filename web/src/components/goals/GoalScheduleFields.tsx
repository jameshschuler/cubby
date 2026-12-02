import { ContributionDayField } from '@/components/goals/ContributionDayField';
import { contributionAmountLabels, frequencyOptions } from '@/components/goals/goal-form-options';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useGoalFormContext } from '@/contexts/goal-form-context';
import { getDefaultContributionDay } from '@/lib/contribution-day';
import type { ViewPeriod } from '@/types/app-data';

export function GoalScheduleFields() {
  const { values, errors, setValues } = useGoalFormContext();

  return (
    <FieldSet>
      <FieldLegend>Scheduling</FieldLegend>
      <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">Frequency</FieldLegend>
          <ToggleGroup
            variant="outline"
            value={[values.period]}
            onValueChange={([state]) => {
              if (state) {
                const period = state as ViewPeriod;
                setValues({
                  period,
                  autoContributionDay: getDefaultContributionDay(period),
                });
              }
            }}
          >
            {frequencyOptions.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value}>
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FieldSet>
        <Field orientation="horizontal">
          <Checkbox
            id="scheduled-contribution"
            checked={values.hasScheduledContribution}
            onCheckedChange={(checked) => setValues({ hasScheduledContribution: checked })}
          />
          <FieldLabel htmlFor="scheduled-contribution">Add a scheduled contribution</FieldLabel>
        </Field>
        {values.hasScheduledContribution && (
          <>
            <Field data-invalid={Boolean(errors.autoContributionAmount)}>
              <FieldLabel htmlFor="contribution-amount">
                {contributionAmountLabels[values.period]}
              </FieldLabel>
              <Input
                id="contribution-amount"
                inputMode="decimal"
                value={values.autoContributionAmount}
                placeholder="$200"
                aria-invalid={Boolean(errors.autoContributionAmount)}
                onChange={(event) => setValues({ autoContributionAmount: event.target.value })}
              />
              <FieldError>{errors.autoContributionAmount}</FieldError>
            </Field>
            <ContributionDayField />
          </>
        )}
      </FieldGroup>
    </FieldSet>
  );
}
