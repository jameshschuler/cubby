import {
  monthlyDayOptions,
  monthOptions,
  weekdayOptions,
  yearlyDayOptions,
} from '@/components/goals/goal-form-options';
import { OptionSelect } from '@/components/goals/OptionSelect';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { useGoalFormContext } from '@/contexts/goal-form-context';
import { getDaysInContributionMonth } from '@/lib/contribution-day';

export function ContributionDayField() {
  const { values, errors, setValues } = useGoalFormContext();
  const anchor = values.autoContributionDay;
  const setAnchor = (autoContributionDay: string) => setValues({ autoContributionDay });
  const [anchorMonth, anchorDay] = anchor.split('-');
  const daysInMonth = getDaysInContributionMonth(Number(anchorMonth));

  const selectMonth = (month: string) => {
    const lastDay = getDaysInContributionMonth(Number(month));
    const day = Math.min(Number(anchorDay), lastDay);
    setAnchor(`${month}-${String(day).padStart(2, '0')}`);
  };

  return (
    <Field data-invalid={Boolean(errors.autoContributionDay)}>
      <FieldLabel htmlFor="contribution-day">Contribution day</FieldLabel>
      {values.period === 'week' && (
        <OptionSelect
          id="contribution-day"
          value={anchor}
          options={weekdayOptions}
          onValueChange={(day) => day && setAnchor(day)}
        />
      )}
      {values.period === 'month' && (
        <OptionSelect
          id="contribution-day"
          value={anchor}
          options={monthlyDayOptions}
          onValueChange={(day) => day && setAnchor(day)}
        />
      )}
      {values.period === 'year' && (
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
      <FieldError>{errors.autoContributionDay}</FieldError>
    </Field>
  );
}
