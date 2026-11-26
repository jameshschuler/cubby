import { accountTypeOptions, categoryOptions } from '@/components/goals/goal-form-options';
import { OptionSelect } from '@/components/goals/OptionSelect';
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useGoalFormContext } from '@/contexts/goal-form-context';

export function GoalAccountFields() {
  const { values, setValues } = useGoalFormContext();

  return (
    <FieldSet>
      <FieldLegend>Account details</FieldLegend>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="goal-institution">Institution</FieldLabel>
          <Input
            id="goal-institution"
            value={values.origin}
            placeholder="Ally, Fidelity…"
            onChange={(event) => setValues({ origin: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="goal-category">Category</FieldLabel>
          <OptionSelect
            id="goal-category"
            value={values.category ?? null}
            options={categoryOptions}
            onValueChange={(category) => setValues({ category: category ?? undefined })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="goal-account-type">Account type</FieldLabel>
          <OptionSelect
            id="goal-account-type"
            value={values.accountType ?? null}
            options={accountTypeOptions}
            onValueChange={(accountType) => setValues({ accountType: accountType ?? undefined })}
          />
        </Field>
      </FieldGroup>
    </FieldSet>
  );
}
