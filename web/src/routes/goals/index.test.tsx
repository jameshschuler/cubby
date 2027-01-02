import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/repository';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

const goalInput: GoalInput = {
  name: 'Vacation',
  institution: 'bonus',
  targetAmount: 1200,
  isRecurring: false,
  period: 'month',
};

async function addGoalWithProgress() {
  await repository.addGoal(goalInput);
  const [goal] = (await repository.load()).goals;
  await repository.addProgress({
    goalId: goal.id,
    amount: 300,
    view: 'one-time',
    anchorDate: new Date(),
  });
  return goal;
}

describe('Goals', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('welcomes a new user', async () => {
    renderApp('/goals');

    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add goal' })).toHaveAttribute('href', '/goals/new');
  });

  it('shows an empty state once every goal is deleted', async () => {
    await repository.updateSettings({ hasCompletedOnboarding: true });
    renderApp('/goals');

    expect(await screen.findByText('No goals yet')).toBeInTheDocument();
  });

  it('lists goals with links to open and edit each one', async () => {
    const goal = await addGoalWithProgress();
    renderApp('/goals');

    expect(await screen.findByRole('heading', { name: 'Vacation' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'bonus' })).toBeInTheDocument();
    expect(screen.getByText('One-time')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vacation' })).toHaveAttribute(
      'href',
      `/goals/${goal.id}`
    );
    expect(screen.getByRole('link', { name: 'Edit Vacation' })).toHaveAttribute(
      'href',
      `/goals/${goal.id}/edit`
    );
  });

  it('keeps an ended goal in the list and marks it', async () => {
    const goal = await addGoalWithProgress();
    await repository.endGoal(goal.id);
    renderApp('/goals');

    const badge = await screen.findByText('Ended');
    expect(badge.closest('li')).toHaveTextContent('Vacation');
  });

  it.each([
    ['Keep history', 1],
    ['Delete history too', 0],
  ])('deletes a goal with "%s"', async (action, remainingEvents) => {
    await addGoalWithProgress();
    renderApp('/goals');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Vacation' }));
    await userEvent.click(await screen.findByRole('button', { name: action }));

    expect(await screen.findByText('No goals yet')).toBeInTheDocument();
    const data = await repository.load();
    expect(data.goals).toEqual([]);
    expect(data.progressEvents).toHaveLength(remainingEvents);
  });

  it('clears a failed delete once the dialog closes', async () => {
    await addGoalWithProgress();
    vi.spyOn(repository, 'deleteGoal').mockRejectedValueOnce(new Error('storage unavailable'));
    renderApp('/goals');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Vacation' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep history' }));
    expect(await screen.findByText("Couldn't delete this goal. Try again.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Vacation' }));

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(screen.queryByText("Couldn't delete this goal. Try again.")).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('groups goals by institution', async () => {
    await repository.addGoal({ ...goalInput, name: 'Brokerage', institution: 'Fidelity' });
    await repository.addGoal({ ...goalInput, name: 'Savings', institution: 'Ally' });
    await repository.addGoal({ ...goalInput, name: 'Cash', institution: '' });
    renderApp('/goals');

    await screen.findByRole('heading', { name: 'Brokerage' });
    const groups = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);
    expect(groups).toEqual(['Ally', 'Fidelity', 'No institution']);
    const ally = screen.getByRole('heading', { name: 'Ally' }).closest('section')!;
    expect(within(ally).getByRole('heading', { name: 'Savings' })).toBeInTheDocument();
  });
});
