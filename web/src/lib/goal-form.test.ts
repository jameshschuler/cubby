import {
  emptyGoalFormValues,
  type GoalFormValues,
  getNameForAccountType,
  goalToFormValues,
  toGoalInput,
  validateGoalForm,
} from '@/lib/goal-form';
import { createGoal } from '@/test/factories';

const validValues: GoalFormValues = {
  ...emptyGoalFormValues,
  name: 'Emergency fund',
  targetAmount: '2500',
};

const scheduledValues: GoalFormValues = {
  ...validValues,
  hasScheduledContribution: true,
  autoContributionAmount: '75',
  autoContributionAnchor: '15',
};

describe('validateGoalForm', () => {
  it('requires a non-empty trimmed name', () => {
    expect(validateGoalForm({ ...validValues, name: '   ' })).toEqual({
      name: 'Account name is required.',
    });
  });

  it.each(['', '0', '-10', 'Infinity', 'ten'])('rejects the target amount "%s"', (targetAmount) => {
    expect(validateGoalForm({ ...validValues, targetAmount })).toEqual({
      targetAmount: 'Target amount must be greater than 0.',
    });
  });

  it('accepts trimmed amounts with dollar signs and separators', () => {
    expect(validateGoalForm({ ...validValues, targetAmount: ' $2,500 ' })).toEqual({});
  });

  it('skips the schedule for one-time goals and when it is turned off', () => {
    const badSchedule = {
      ...scheduledValues,
      autoContributionAmount: '',
      autoContributionAnchor: '',
    };

    expect(validateGoalForm({ ...badSchedule, isRecurring: false })).toEqual({});
    expect(validateGoalForm({ ...badSchedule, hasScheduledContribution: false })).toEqual({});
  });

  it.each(['', '0', 'Infinity'])(
    'rejects the contribution amount "%s"',
    (autoContributionAmount) => {
      expect(validateGoalForm({ ...scheduledValues, autoContributionAmount })).toEqual({
        autoContributionAmount: 'Scheduled monthly contribution must be greater than 0.',
      });
    }
  );

  it('rejects a malformed schedule', () => {
    expect(
      validateGoalForm({
        ...scheduledValues,
        recurringState: 'year',
        autoContributionAnchor: 'abc',
      })
    ).toEqual({
      autoContributionAnchor: 'Choose a valid contribution schedule for this frequency.',
    });
  });

  it('accepts a valid schedule', () => {
    expect(validateGoalForm(scheduledValues)).toEqual({});
  });
});

describe('toGoalInput', () => {
  it('parses amounts and normalizes the schedule', () => {
    expect(
      toGoalInput({ ...scheduledValues, targetAmount: '$2,500', autoContributionAnchor: '45' })
    ).toEqual({
      name: 'Emergency fund',
      nickname: '',
      origin: '',
      accountType: undefined,
      targetAmount: 2500,
      isRecurring: true,
      recurringState: 'month',
      autoContributionAmount: 75,
      autoContributionAnchor: '31',
    });
  });

  it('drops the schedule when it is turned off or the goal is one-time', () => {
    for (const values of [
      { ...scheduledValues, hasScheduledContribution: false },
      { ...scheduledValues, isRecurring: false },
    ]) {
      expect(toGoalInput(values)).toMatchObject({
        autoContributionAmount: undefined,
        autoContributionAnchor: undefined,
      });
    }
  });
});

describe('goalToFormValues', () => {
  it('fills the form from a saved goal and back', () => {
    const goal = createGoal({
      name: 'Roth IRA',
      nickname: 'Retirement',
      targetAmount: 7000,
      isRecurring: true,
      recurringState: 'year',
      autoContributionAmount: 583.33,
      autoContributionAnchor: '04-15',
      accountType: 'roth ira',
    });

    const values = goalToFormValues(goal);

    expect(values).toMatchObject({
      targetAmount: '7000',
      hasScheduledContribution: true,
      autoContributionAmount: '583.33',
      autoContributionAnchor: '04-15',
    });
    expect(toGoalInput(values, goal.nickname)).toMatchObject({
      name: 'Roth IRA',
      nickname: 'Retirement',
      targetAmount: 7000,
      autoContributionAmount: 583.33,
      autoContributionAnchor: '04-15',
      accountType: 'roth ira',
    });
  });

  it('uses the default schedule day when the goal has none', () => {
    const goal = createGoal({ isRecurring: true, recurringState: 'week' });

    expect(goalToFormValues(goal)).toMatchObject({
      hasScheduledContribution: false,
      autoContributionAmount: '',
      autoContributionAnchor: '5',
    });
  });

  it.each([
    ['year', '1-5', '01-05'],
    ['month', '05', '5'],
    ['week', 'garbage', '5'],
  ] as const)('normalizes a saved %s day of "%s" to "%s"', (recurringState, anchor, expected) => {
    const goal = createGoal({ isRecurring: true, recurringState, autoContributionAnchor: anchor });

    expect(goalToFormValues(goal).autoContributionAnchor).toBe(expected);
  });
});

describe('getNameForAccountType', () => {
  it('fills an empty name from the account type', () => {
    expect(getNameForAccountType(emptyGoalFormValues, 'roth ira')).toBe('Roth IRA');
  });

  it('replaces a name it filled in earlier', () => {
    const values = { ...emptyGoalFormValues, accountType: 'roth ira' as const, name: 'Roth IRA' };

    expect(getNameForAccountType(values, 'hysa')).toBe('HYSA');
  });

  it('keeps a name the user typed', () => {
    const values = { ...emptyGoalFormValues, accountType: 'hysa' as const, name: 'Rainy day fund' };

    expect(getNameForAccountType(values, 'roth ira')).toBe('Rainy day fund');
  });

  it('leaves the name alone for other or no account type', () => {
    const values = { ...emptyGoalFormValues, accountType: 'roth ira' as const, name: 'Roth IRA' };

    expect(getNameForAccountType(values, 'other')).toBe('Roth IRA');
    expect(getNameForAccountType(values, undefined)).toBe('Roth IRA');
    expect(getNameForAccountType(emptyGoalFormValues, 'other')).toBe('');
  });
});
