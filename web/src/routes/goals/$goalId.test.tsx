import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/app-data-updates';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  nickname: 'Rainy day',
  origin: '',
  targetAmount: 2500,
  isRecurring: true,
  recurringState: 'month',
  autoContributionAmount: 200,
  autoContributionAnchor: '15',
};

describe('Edit goal', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('fills the form and saves changes', async () => {
    const [goal] = (await repository.addGoal(goalInput)).goals;
    renderApp(`/goals/${goal.id}`);

    const name = await screen.findByLabelText('Account name');
    expect(name).toHaveValue('Emergency fund');
    expect(screen.getByLabelText('Monthly contribution')).toHaveValue('200');
    expect(screen.getByLabelText('Contribution day')).toHaveTextContent('15');
    expect(screen.getByLabelText('Category')).toHaveTextContent('None');

    await userEvent.clear(name);
    await userEvent.type(name, 'Rainy day fund');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(await screen.findByRole('heading', { name: 'Rainy day fund' })).toBeInTheDocument();
    expect((await repository.load()).goals[0]).toMatchObject({
      name: 'Rainy day fund',
      nickname: 'Rainy day',
      autoContributionStartAt: goal.autoContributionStartAt,
    });
  });

  it('turns off the scheduled contribution', async () => {
    const [goal] = (await repository.addGoal(goalInput)).goals;
    renderApp(`/goals/${goal.id}`);

    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Add a scheduled contribution' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await screen.findByRole('heading', { name: 'Goals' });
    expect((await repository.load()).goals[0]).toMatchObject({
      autoContributionAmount: undefined,
      autoContributionAnchor: undefined,
    });
  });

  it('explains when the goal no longer exists', async () => {
    renderApp('/goals/missing-goal');

    expect(await screen.findByRole('heading', { name: 'Goal not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to goals' })).toHaveAttribute('href', '/goals');
  });
});
