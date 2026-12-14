import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/repository';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  institution: '',
  targetAmount: 2500,
  isRecurring: true,
  period: 'month',
  autoContributionAmount: 200,
  autoContributionDay: '15',
};

describe('Edit goal', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('fills the form and saves changes', async () => {
    await repository.addGoal(goalInput);
    const [goal] = (await repository.load()).goals;
    renderApp(`/goals/${goal.id}/edit`);

    const name = await screen.findByLabelText('Account name');
    expect(name).toHaveValue('Emergency fund');
    expect(screen.getByLabelText('Monthly contribution')).toHaveValue('200');
    expect(screen.getByLabelText('Contribution day')).toHaveTextContent('15');

    await userEvent.clear(name);
    await userEvent.type(name, 'Rainy day fund');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(await screen.findByRole('heading', { name: 'Rainy day fund' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Contribution history' })).toBeInTheDocument();
    expect((await repository.load()).goals[0]).toMatchObject({
      name: 'Rainy day fund',
    });
  });

  it('turns off the scheduled contribution', async () => {
    await repository.addGoal(goalInput);
    const [goal] = (await repository.load()).goals;
    renderApp(`/goals/${goal.id}/edit`);

    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Add a scheduled contribution' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await screen.findByRole('heading', { name: 'Contribution history' });
    expect((await repository.load()).goals[0]).toMatchObject({
      autoContributionAmount: undefined,
      autoContributionDay: undefined,
    });
  });

  it('explains when the goal no longer exists', async () => {
    renderApp('/goals/missing-goal/edit');

    expect(await screen.findByRole('heading', { name: 'Goal not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to goals' })).toHaveAttribute('href', '/goals');
  });
});
