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

export function GoalBasicsFields() {
  const { values, errors, setValues } = useGoalFormContext();

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(errors.name)}>
        <FieldLabel htmlFor="goal-name">Account name</FieldLabel>
        <Input
          id="goal-name"
          value={values.name}
          placeholder="Emergency fund"
          aria-invalid={Boolean(errors.name)}
          onChange={(event) => setValues({ name: event.target.value })}
        />
        <FieldError>{errors.name}</FieldError>
      </Field>
      <Field data-invalid={Boolean(errors.targetAmount)}>
        <FieldLabel htmlFor="goal-target">Target amount</FieldLabel>
        <Input
          id="goal-target"
          inputMode="decimal"
          value={values.targetAmount}
          placeholder="$2,500"
          aria-invalid={Boolean(errors.targetAmount)}
          onChange={(event) => setValues({ targetAmount: event.target.value })}
        />
        <FieldError>{errors.targetAmount}</FieldError>
      </Field>
      <FieldSet>
        <FieldLegend variant="label">Goal type</FieldLegend>
        <ToggleGroup
          variant="outline"
          value={[values.isRecurring ? 'recurring' : 'one-time']}
          onValueChange={([type]) => {
            if (type) {
              setValues({ isRecurring: type === 'recurring' });
            }
          }}
        >
          <ToggleGroupItem value="recurring">Recurring</ToggleGroupItem>
          <ToggleGroupItem value="one-time">One-time</ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
    </FieldGroup>
  );
}
