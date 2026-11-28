import { OptionSelect } from '@/components/goals/OptionSelect';
import { Field, FieldLabel } from '@/components/ui/field';
import { useStatsContext } from '@/contexts/stats-context';

export function StatsFilters() {
  const { goals, selection, selectGoal, yearTotals, year, selectYear } = useStatsContext();
  const goalOptions = [
    { value: 'all', label: 'All goals' },
    ...goals.map((goal) => ({ value: goal.id, label: goal.name })),
  ];
  const yearOptions = yearTotals.map((entry) => ({
    value: String(entry.year),
    label: String(entry.year),
  }));

  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3 sm:max-w-md">
      <Field>
        <FieldLabel htmlFor="stats-goal">Goal</FieldLabel>
        <OptionSelect
          id="stats-goal"
          value={selection}
          options={goalOptions}
          onValueChange={(value) => value && selectGoal(value)}
        />
      </Field>
      {year !== null && (
        <Field>
          <FieldLabel htmlFor="stats-year">Year</FieldLabel>
          <OptionSelect
            id="stats-year"
            value={String(year)}
            options={yearOptions}
            onValueChange={(value) => value && selectYear(Number(value))}
          />
        </Field>
      )}
    </div>
  );
}
