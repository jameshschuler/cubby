import {
  monthlyDayOptions,
  monthOptions,
  weekdayOptions,
  yearlyDayOptions,
} from '@/components/goals/goal-form-options';
import { OptionSelect } from '@/components/goals/OptionSelect';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { useGoalFormContext } from '@/contexts/goal-form-context';
import { getDaysInAnchorMonth } from '@/lib/automatic-contributions';

export function ContributionDayField() {
  const { values, errors, setValues } = useGoalFormContext();
  const anchor = values.autoContributionAnchor;
  const setAnchor = (autoContributionAnchor: string) => setValues({ autoContributionAnchor });
  const [anchorMonth, anchorDay] = anchor.split('-');
  const daysInMonth = getDaysInAnchorMonth(Number(anchorMonth));

  const selectMonth = (month: string) => {
    const lastDay = getDaysInAnchorMonth(Number(month));
    const day = Math.min(Number(anchorDay), lastDay);
    setAnchor(`${month}-${String(day).padStart(2, '0')}`);
  };

  return (
    <Field data-invalid={Boolean(errors.autoContributionAnchor)}>
      <FieldLabel htmlFor="contribution-day">Contribution day</FieldLabel>
      {values.recurringState === 'week' && (
        <OptionSelect
          id="contribution-day"
          value={anchor}
          options={weekdayOptions}
          onValueChange={(day) => day && setAnchor(day)}
        />
      )}
      {values.recurringState === 'month' && (
        <OptionSelect
          id="contribution-day"
          value={anchor}
          options={monthlyDayOptions}
          onValueChange={(day) => day && setAnchor(day)}
        />
      )}
      {values.recurringState === 'year' && (
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
          <OptionSelect
            id="contribution-day"
            label="Contribution month"
            value={anchorMonth}
            options={monthOptions}
            onValueChange={(month) => month && selectMonth(month)}
          />
          <OptionSelect
            label="Contribution day of month"
            value={anchorDay}
            options={yearlyDayOptions.map((option) => ({
              ...option,
              disabled: Number(option.value) > daysInMonth,
            }))}
            onValueChange={(day) => day && setAnchor(`${anchorMonth}-${day}`)}
          />
        </div>
      )}
      <FieldError>{errors.autoContributionAnchor}</FieldError>
    </Field>
  );
}
