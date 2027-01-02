import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/repository';
import { repository } from '@/lib/repository';
import { recordScheduledContribution } from '@/test/fake-api';
import { renderApp } from '@/test/render-app';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  institution: 'Ally',
  accountType: 'hysa',
  targetAmount: 500,
  isRecurring: true,
  period: 'month',
};

async function addGoal() {
  await repository.addGoal(goalInput);
  const [goal] = (await repository.load()).goals;
  return goal;
}

async function logProgress(goalId: string, amount: number, anchorDate: Date) {
  await repository.addProgress({ goalId, amount, view: 'month', anchorDate });
}

const formatDay = (date: Date) =>
  date.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

describe('Goal', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('lists every contribution newest first with its date', async () => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    await logProgress(goal.id, 350.5, new Date(2025, 2, 15));
    renderApp(`/goals/${goal.id}`);

    const history = (
      await screen.findByRole('heading', { name: 'Contribution history' })
    ).closest<HTMLElement>('[data-slot=card]')!;
    await vi.waitFor(() =>
      expect(
        within(history)
          .getAllByRole('listitem')
          .map((row) => row.textContent)
      ).toEqual([
        `${formatDay(new Date(2025, 2, 1))}$350.50`,
        `${formatDay(new Date(2025, 0, 1))}$200`,
      ])
    );
  });

  it('shows the total saved and the goal details', async () => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    await logProgress(goal.id, 300, new Date(2025, 1, 15));
    renderApp(`/goals/${goal.id}`);

    const total = await screen.findByText('Total saved');
    await vi.waitFor(() => expect(total.nextSibling).toHaveTextContent('$500'));
    expect(screen.getByText('Target').nextSibling).toHaveTextContent('$500');
    expect(screen.getByText('Institution').nextSibling).toHaveTextContent('Ally');
  });

  it('explains an empty history', async () => {
    const goal = await addGoal();
    renderApp(`/goals/${goal.id}`);

    expect(await screen.findByText(/No contributions yet/)).toBeInTheDocument();
    expect(screen.getByText('Total saved').nextSibling).toHaveTextContent('$0');
  });

  it('changes the amount of a contribution', async () => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: /^Edit \$200 contribution/ }));
    const amount = await screen.findByLabelText('Amount');
    await userEvent.clear(amount);
    await userEvent.type(amount, '275.25');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('button', { name: /^Edit \$275\.25 contribution/ })
    ).toBeInTheDocument();
    expect((await repository.load()).progressEvents).toEqual([
      expect.objectContaining({ amount: 275.25 }),
    ]);
  });

  it('deletes a contribution', async () => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: /^Edit \$200 contribution/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByText(/No contributions yet/)).toBeInTheDocument();
    expect((await repository.load()).progressEvents).toEqual([]);
  });

  it('lets a scheduled contribution be set to $0 but not deleted', async () => {
    const goal = await addGoal();
    recordScheduledContribution(goal.id, 20000, new Date(2025, 0, 15).toISOString());
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: /^Edit \$200 contribution/ }));

    expect(await screen.findByText(/can't be deleted/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    const amount = screen.getByLabelText('Amount');
    await userEvent.clear(amount);
    await userEvent.type(amount, '0');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('button', { name: /^Edit \$0 contribution/ })
    ).toBeInTheDocument();
  });

  it.each(['-5', '0'])('keeps the amount when it is %s', async (input) => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: /^Edit \$200 contribution/ }));
    const amount = await screen.findByLabelText('Amount');
    await userEvent.clear(amount);
    await userEvent.type(amount, input);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter an amount greater than 0.')).toBeInTheDocument();
    expect((await repository.load()).progressEvents[0].amount).toBe(200);
  });

  it('opens the edit form', async () => {
    const goal = await addGoal();
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('link', { name: 'Edit' }));

    expect(await screen.findByLabelText('Account name')).toHaveValue('Emergency fund');
  });

  it('ends a goal and keeps its history', async () => {
    const goal = await addGoal();
    await logProgress(goal.id, 200, new Date(2025, 0, 15));
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: 'End' }));
    await userEvent.click(await screen.findByRole('button', { name: 'End goal' }));

    expect(await screen.findByText(/^Ended on/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'End' })).not.toBeInTheDocument();
    expect(screen.getByText('Total saved').nextSibling).toHaveTextContent('$200');
    expect((await repository.load()).goals[0].endedAt).toEqual(expect.any(String));
  });

  it('resumes an ended goal', async () => {
    const goal = await addGoal();
    await repository.endGoal(goal.id);
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(await screen.findByRole('button', { name: 'Resume' }));

    expect(await screen.findByRole('button', { name: 'End' })).toBeInTheDocument();
    expect((await repository.load()).goals[0].endedAt).toBeUndefined();
  });

  it('explains when the goal no longer exists', async () => {
    renderApp('/goals/missing-goal');

    expect(await screen.findByRole('heading', { name: 'Goal not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to goals' })).toHaveAttribute('href', '/goals');
  });
});
