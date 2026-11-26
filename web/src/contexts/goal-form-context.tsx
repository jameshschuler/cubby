import { createContext, type PropsWithChildren, useContext, useState } from 'react';

import type { GoalFormErrors, GoalFormValues } from '@/lib/goal-form';

export interface GoalFormContextValue {
  values: GoalFormValues;
  errors: GoalFormErrors;
  setValues: (changes: Partial<GoalFormValues>) => void;
  setErrors: (errors: GoalFormErrors) => void;
}

const GoalFormContext = createContext<GoalFormContextValue | null>(null);

const scheduleFields = new Set<string>([
  'isRecurring',
  'hasScheduledContribution',
  'recurringState',
]);

export function GoalFormProvider({
  initialValues,
  children,
}: PropsWithChildren<{ initialValues: GoalFormValues }>) {
  const [values, setFormValues] = useState(initialValues);
  const [errors, setErrors] = useState<GoalFormErrors>({});

  const setValues = (changes: Partial<GoalFormValues>) => {
    setFormValues((current) => ({ ...current, ...changes }));
    const cleared = new Set<string>(Object.keys(changes));
    if ([...cleared].some((field) => scheduleFields.has(field))) {
      cleared.add('autoContributionAmount');
      cleared.add('autoContributionAnchor');
    }
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([field]) => !cleared.has(field)))
    );
  };

  return (
    <GoalFormContext value={{ values, errors, setValues, setErrors }}>{children}</GoalFormContext>
  );
}

export function useGoalFormContext() {
  const context = useContext(GoalFormContext);
  if (!context) {
    throw new Error('useGoalFormContext must be used within a GoalFormProvider');
  }

  return context;
}
