import { deleteGoalState } from '@/lib/delete-goal';
import { createGoal, createProgressEvent } from '@/test/factories';
import {
  addGoal,
  addProgress,
  type GoalInput,
  replaceGoalProgress,
  updateGoal,
} from '@/lib/app-data-updates';
import { defaultData } from '@/lib/storage';

const goalInput: GoalInput = {
  name: ' Emergency fund ',
  nickname: 'Rainy day',
  origin: 'Salary',
  category: 'short-term savings',
  accountType: 'hysa',
  targetAmount: 2500,
  autoContributionAmount: 100,
  autoContributionAnchor: '15',
  isRecurring: true,
  recurringState: 'month',
};

describe('app data updates', () => {
  it('supports creating, editing, deleting a goal, and updating a contribution', () => {
    let data = addGoal(defaultData, goalInput);
    const goalId = data.goals[0].id;

    expect(goalId).toMatch(/^[0-9a-f-]{36}$/);
    expect(data.goals[0].name).toBe('Emergency fund');
    expect(data.settings.hasCompletedOnboarding).toBe(true);

    data = updateGoal(data, goalId, {
      ...goalInput,
      name: 'Vacation fund',
      targetAmount: 3000,
    });
    expect(data.goals[0]).toMatchObject({ name: 'Vacation fund', targetAmount: 3000 });

    const anchorDate = new Date('2026-07-10');
    data = addProgress(data, { goalId, amount: 120, view: 'one-time', anchorDate });
    expect(data.progressEvents).toMatchObject([{ goalId, amount: 120, source: 'manual' }]);

    data = replaceGoalProgress(data, { goalId, amount: 180, view: 'one-time', anchorDate });
    expect(data.progressEvents).toMatchObject([{ goalId, amount: 180, source: 'manual' }]);

    data = deleteGoalState(data, goalId);
    expect(data.goals).toHaveLength(0);
    expect(data.progressEvents).toHaveLength(0);
  });

  it('drops contribution settings from goals that do not recur', () => {
    const data = addGoal(defaultData, { ...goalInput, isRecurring: false });

    expect(data.goals[0]).toMatchObject({
      cadence: 'monthly',
      autoContributionAmount: undefined,
      autoContributionAnchor: undefined,
    });
  });

  it('restarts the contribution schedule only when contribution settings change', () => {
    let data = addGoal(defaultData, goalInput, new Date('2026-01-10T12:00:00.000Z'));
    const goalId = data.goals[0].id;
    expect(data.goals[0].autoContributionStartAt).toBe('2026-01-10T12:00:00.000Z');

    const later = new Date('2026-02-10T12:00:00.000Z');
    data = updateGoal(data, goalId, { ...goalInput, name: 'Rainy day fund' }, later);
    expect(data.goals[0].autoContributionStartAt).toBe('2026-01-10T12:00:00.000Z');

    data = updateGoal(data, goalId, { ...goalInput, autoContributionAmount: 250 }, later);
    expect(data.goals[0].autoContributionStartAt).toBe('2026-02-10T12:00:00.000Z');
  });

  it('treats a missing anchor and the default anchor as the same schedule', () => {
    const goal = createGoal({
      id: 'goal-1',
      isRecurring: true,
      recurringState: 'month',
      autoContributionAmount: 100,
      autoContributionAnchor: undefined,
      autoContributionStartAt: '2026-01-10T12:00:00.000Z',
    });

    const data = updateGoal(
      { ...defaultData, goals: [goal] },
      'goal-1',
      { ...goalInput, autoContributionAnchor: '1' },
      new Date('2026-02-10T12:00:00.000Z')
    );

    expect(data.goals[0].autoContributionStartAt).toBe('2026-01-10T12:00:00.000Z');
  });

  it('counts automatic contributions when setting a one-time total', () => {
    const data = {
      ...defaultData,
      goals: [createGoal({ id: 'goal-1' })],
      progressEvents: [
        createProgressEvent({ id: 'auto', goalId: 'goal-1', amount: 300, source: 'automatic' }),
        createProgressEvent({ id: 'manual', goalId: 'goal-1', amount: 50 }),
      ],
    };

    const result = replaceGoalProgress(data, {
      goalId: 'goal-1',
      amount: 1000,
      view: 'one-time',
      anchorDate: new Date(),
    });

    expect(result.progressEvents.map((event) => [event.source, event.amount])).toEqual([
      ['manual', 700],
      ['automatic', 300],
    ]);
  });

  it('replaces manual entries in the period and keeps automatic ones', () => {
    const anchorDate = new Date(2026, 6, 10);
    const data = {
      ...defaultData,
      goals: [createGoal({ id: 'goal-1' })],
      progressEvents: [
        createProgressEvent({
          id: 'auto',
          goalId: 'goal-1',
          amount: 100,
          source: 'automatic',
          eventDate: new Date(2026, 6, 1, 12).toISOString(),
        }),
        createProgressEvent({
          id: 'manual-this-month',
          goalId: 'goal-1',
          amount: 40,
          eventDate: new Date(2026, 6, 5, 12).toISOString(),
        }),
        createProgressEvent({
          id: 'manual-last-month',
          goalId: 'goal-1',
          amount: 70,
          eventDate: new Date(2026, 5, 5, 12).toISOString(),
        }),
      ],
    };

    const result = replaceGoalProgress(data, {
      goalId: 'goal-1',
      amount: 250,
      view: 'month',
      anchorDate,
    });

    expect(result.progressEvents.map((event) => [event.source, event.amount])).toEqual([
      ['manual', 150],
      ['automatic', 100],
      ['manual', 70],
    ]);
  });
});
