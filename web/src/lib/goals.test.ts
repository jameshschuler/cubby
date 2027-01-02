import {
  getDisplayedGoalProgress,
  getGoalDetails,
  getGoalEndedLabel,
  getGoalScheduleLabel,
  getGoalsForView,
  getAccountTypeTag,
  getProgressPercent,
  getProgressStatus,
  getRemainingAmount,
  groupByInstitution,
} from '@/lib/goals';
import { formatDate } from '@/lib/formatters';
import { createGoal, createProgressEvent } from '@/test/factories';

describe('getGoalsForView', () => {
  const weekly = createGoal({ id: 'weekly', isRecurring: true, period: 'week' });
  const monthly = createGoal({ id: 'monthly', isRecurring: true, period: 'month' });
  const oneTime = createGoal({ id: 'one-time', isRecurring: false });
  const goals = [weekly, monthly, oneTime];

  it.each([
    ['week', ['weekly']],
    ['month', ['monthly']],
    ['year', []],
    ['one-time', ['one-time']],
  ] as const)('shows only %s goals', (view, expectedIds) => {
    expect(getGoalsForView(goals, view, new Date()).map((goal) => goal.id)).toEqual(expectedIds);
  });

  describe('an ended goal', () => {
    const endedAt = new Date(2027, 0, 15).toISOString();

    it.each([
      ['month', new Date(2026, 11, 20), true],
      ['month', new Date(2027, 0, 1), false],
      ['month', new Date(2027, 1, 1), false],
      ['week', new Date(2027, 0, 9), true],
      ['week', new Date(2027, 0, 12), false],
      ['year', new Date(2026, 5, 1), true],
      ['year', new Date(2027, 5, 1), false],
    ] as const)('in the %s of %s shows: %s', (period, anchorDate, shown) => {
      const goal = createGoal({ id: 'ended', isRecurring: true, period, endedAt });

      expect(getGoalsForView([goal], period, anchorDate)).toHaveLength(shown ? 1 : 0);
    });

    it('never shows when it is one-time', () => {
      const goal = createGoal({ isRecurring: false, endedAt });

      expect(getGoalsForView([goal], 'one-time', new Date(2026, 0, 1))).toEqual([]);
    });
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
    [995, 1000, 99],
    [0.7 + 0.1, 0.8, 100],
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

describe('getAccountTypeTag', () => {
  it('shows the account type when it adds something to the name', () => {
    expect(getAccountTypeTag(createGoal({ accountType: 'hysa' }), 'Emergency fund')).toBe('HYSA');
  });

  it('hides the account type when the name already says it or there is none', () => {
    expect(getAccountTypeTag(createGoal({ accountType: 'roth ira' }), 'Roth IRA')).toBeNull();
    expect(getAccountTypeTag(createGoal(), 'Emergency fund')).toBeNull();
  });
});

describe('groupByInstitution', () => {
  it('groups A–Z ignoring case and spacing, with no institution last', () => {
    const goals = [
      createGoal({ id: 'a', institution: 'Fidelity' }),
      createGoal({ id: 'b', institution: '' }),
      createGoal({ id: 'c', institution: 'ally ' }),
      createGoal({ id: 'd', institution: 'Ally' }),
      createGoal({ id: 'e', institution: 'Fidelity  Investments' }),
      createGoal({ id: 'f', institution: 'fidelity investments' }),
      createGoal({ id: 'g', institution: 'No institution' }),
    ];

    const groups = groupByInstitution(goals, (goal) => goal.institution);

    expect(groups.map((group) => [group.label, group.items.map((goal) => goal.id)])).toEqual([
      ['ally', ['c', 'd']],
      ['Fidelity', ['a']],
      ['Fidelity Investments', ['e', 'f']],
      ['No institution', ['g']],
      ['No institution', ['b']],
    ]);
  });

  it('returns no groups for no goals', () => {
    expect(groupByInstitution([], () => '')).toEqual([]);
  });
});

describe('getGoalScheduleLabel', () => {
  it('describes one-time, recurring and scheduled goals', () => {
    expect(getGoalScheduleLabel(createGoal({ isRecurring: false }))).toBe('One-time');
    expect(getGoalScheduleLabel(createGoal({ isRecurring: true, period: 'week' }))).toBe(
      'Every week'
    );
    expect(
      getGoalScheduleLabel(
        createGoal({ isRecurring: true, period: 'month', autoContributionAmount: 150 })
      )
    ).toBe('$150 / month scheduled');
  });

  it('leaves out the scheduled amount once the goal has ended', () => {
    const goal = createGoal({
      isRecurring: true,
      period: 'month',
      autoContributionAmount: 150,
      endedAt: new Date(2026, 10, 20).toISOString(),
    });

    expect(getGoalScheduleLabel(goal)).toBe('Every month');
  });
});

describe('getGoalEndedLabel', () => {
  const endedAt = new Date(2026, 10, 20, 12).toISOString();
  const endedOn = `Ended on ${formatDate(endedAt)}.`;

  it('is missing while the goal is active', () => {
    expect(getGoalEndedLabel(createGoal())).toBeNull();
  });

  it.each([
    [true, `${endedOn} Home shows it only before that week.`],
    [false, `${endedOn} Home no longer shows it.`],
  ])('explains where a goal that is recurring: %s still shows', (isRecurring, label) => {
    expect(getGoalEndedLabel(createGoal({ isRecurring, period: 'week', endedAt }))).toBe(label);
  });
});

describe('getGoalDetails', () => {
  it('lists every detail the goal has', () => {
    const goal = createGoal({
      targetAmount: 7000,
      isRecurring: true,
      period: 'year',
      institution: 'Fidelity',
      accountType: 'roth ira',
    });

    expect(getGoalDetails(goal)).toEqual([
      ['Target', '$7,000'],
      ['Schedule', 'Every year'],
      ['Institution', 'Fidelity'],
      ['Account type', 'Roth IRA'],
    ]);
  });

  it('leaves out a missing institution and account type', () => {
    expect(getGoalDetails(createGoal({ targetAmount: 1800 }))).toEqual([
      ['Target', '$1,800'],
      ['Schedule', 'One-time'],
    ]);
  });
});

describe('getRemainingAmount', () => {
  it.each([
    [350, 1000, 650],
    [0, 1000, 1000],
    [1000, 1000, 0],
    [1200, 1000, 0],
    [0.1 + 0.2, 1, 0.7],
  ])('leaves %s of %s at %s', (progress, target, expected) => {
    expect(getRemainingAmount(progress, target)).toBe(expected);
  });
});
