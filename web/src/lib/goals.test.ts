import {
  formatGoalTag,
  getDisplayedGoalProgress,
  getGoalScheduleLabel,
  getGoalsForView,
  getGoalTags,
  getProgressPercent,
  getProgressStatus,
} from '@/lib/goals';
import { createGoal, createProgressEvent } from '@/test/factories';

describe('getGoalsForView', () => {
  const weekly = createGoal({ id: 'weekly', isRecurring: true, recurringState: 'week' });
  const monthly = createGoal({ id: 'monthly', isRecurring: true, recurringState: 'month' });
  const oneTime = createGoal({ id: 'one-time', isRecurring: false });
  const goals = [weekly, monthly, oneTime];

  it.each([
    ['week', ['weekly']],
    ['month', ['monthly']],
    ['year', []],
    ['one-time', ['one-time']],
  ] as const)('shows only %s goals', (view, expectedIds) => {
    expect(getGoalsForView(goals, view).map((goal) => goal.id)).toEqual(expectedIds);
  });
});

describe('getDisplayedGoalProgress', () => {
  const goal = createGoal({ id: 'goal-1' });
  const events = [
    createProgressEvent({
      goalId: 'goal-1',
      amount: 100,
      eventDate: new Date(2026, 6, 5).toISOString(),
    }),
    createProgressEvent({
      goalId: 'goal-1',
      amount: 40,
      eventDate: new Date(2026, 5, 5).toISOString(),
    }),
    createProgressEvent({
      goalId: 'goal-2',
      amount: 999,
      eventDate: new Date(2026, 6, 5).toISOString(),
    }),
  ];

  it('counts every contribution for one-time goals', () => {
    expect(getDisplayedGoalProgress(goal, events, 'one-time', new Date(2026, 6, 10))).toBe(140);
  });

  it('counts only the selected period for recurring views', () => {
    expect(getDisplayedGoalProgress(goal, events, 'month', new Date(2026, 6, 10))).toBe(100);
  });
});

describe('getProgressPercent', () => {
  it.each([
    [50, 200, 25],
    [0, 200, 0],
    [-50, 200, 0],
    [250, 200, 125],
    [100_000, 10, 999],
    [100, 0, 0],
  ])('progress %d of %d is %d%%', (progress, target, expected) => {
    expect(getProgressPercent(progress, target)).toBe(expected);
  });
});

describe('getProgressStatus', () => {
  it('shows the percent until the goal is complete', () => {
    expect(getProgressStatus(99)).toBe('99% complete');
    expect(getProgressStatus(100)).toBe('Complete');
    expect(getProgressStatus(140)).toBe('Complete');
  });
});

describe('formatGoalTag', () => {
  it.each([
    ['salary', 'Salary'],
    ['side hustle', 'Side Hustle'],
    ['part-time job', 'Part-Time Job'],
  ])('formats %s as %s', (value, expected) => {
    expect(formatGoalTag(value)).toBe(expected);
  });
});

describe('getGoalTags', () => {
  it('shows the first two of origin, account type and category', () => {
    const goal = createGoal({ origin: 'bonus', accountType: 'roth ira', category: 'investing' });

    expect(getGoalTags(goal)).toEqual(['Bonus', 'Roth IRA']);
  });

  it('skips missing values', () => {
    expect(getGoalTags(createGoal({ origin: '', category: 'long-term savings' }))).toEqual([
      'Long Term',
    ]);
    expect(getGoalTags(createGoal({ origin: '' }))).toEqual([]);
  });
});

describe('getGoalScheduleLabel', () => {
  it('describes one-time, recurring and scheduled goals', () => {
    expect(getGoalScheduleLabel(createGoal({ isRecurring: false }))).toBe('One-time');
    expect(getGoalScheduleLabel(createGoal({ isRecurring: true, recurringState: 'week' }))).toBe(
      'Every week'
    );
    expect(
      getGoalScheduleLabel(
        createGoal({ isRecurring: true, recurringState: 'month', autoContributionAmount: 150 })
      )
    ).toBe('$150 / month scheduled');
  });
});
