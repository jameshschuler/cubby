import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/repository';
import { getViewLabel, shiftAnchorDate } from '@/lib/calculations';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

const monthlyGoal: GoalInput = {
  name: 'Emergency fund',
  institution: 'salary',
  accountType: 'hysa',
  targetAmount: 1000,
  isRecurring: true,
  period: 'month',
};

describe('Home', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('welcomes a new user and links to goal creation and settings', async () => {
    renderApp('/');

    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create first goal' })).toHaveAttribute(
      'href',
      '/goals/new'
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });

  it('shows the goals for the selected view, grouped by institution', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');

    const goal = (await screen.findByRole('heading', { name: 'Emergency fund' })).closest('li')!;
    expect(within(goal).getByText('0% complete')).toBeInTheDocument();
    expect(
      within(goal).getByRole('progressbar', { name: 'Emergency fund progress' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'salary' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Yearly' }));

    expect(await screen.findByText('No yearly goals yet')).toBeInTheDocument();
  });

  it('opens a goal from its card', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');

    await userEvent.click(await screen.findByRole('link', { name: 'Emergency fund' }));

    expect(
      await screen.findByRole('heading', { name: 'Contribution history' })
    ).toBeInTheDocument();
  });

  it('always opens on the monthly view', async () => {
    const { unmount } = renderApp('/');
    await userEvent.click(await screen.findByRole('tab', { name: 'Yearly' }));
    unmount();

    renderApp('/');

    expect(await screen.findByRole('tab', { name: 'Monthly' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('moves between periods', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');
    const today = new Date();

    expect(
      await screen.findByRole('heading', { name: getViewLabel('month', today) })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Previous period' }));

    expect(
      screen.getByRole('heading', {
        name: getViewLabel('month', shiftAnchorDate('month', today, -1)),
      })
    ).toBeInTheDocument();
  });

  it('hides an ended goal from this month on but keeps it in earlier months', async () => {
    await repository.addGoal(monthlyGoal);
    const [goal] = (await repository.load()).goals;
    await repository.endGoal(goal.id);
    renderApp('/');

    expect(await screen.findByText('No monthly goals yet')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Previous period' }));

    expect(await screen.findByRole('heading', { name: 'Emergency fund' })).toBeInTheDocument();
  });

  async function addMonthlyGoalWithProgress(amount: number) {
    await repository.addGoal(monthlyGoal);
    const [goal] = (await repository.load()).goals;
    await repository.addProgress({
      goalId: goal.id,
      amount,
      view: 'month',
      anchorDate: new Date(),
    });
  }

  it('marks a goal as completed by adding what is left', async () => {
    await addMonthlyGoalWithProgress(250);
    renderApp('/');
    const goal = (await screen.findByRole('heading', { name: 'Emergency fund' })).closest('li')!;
    await vi.waitFor(() => expect(within(goal).getByText('25% complete')).toBeInTheDocument());

    await userEvent.click(
      within(goal).getByRole('button', { name: 'Add contribution to Emergency fund' })
    );
    expect(await screen.findByText('left to reach the target')).toHaveTextContent('$750');
    await userEvent.click(screen.getByRole('button', { name: 'Mark as completed' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(within(goal).getByText('Complete')).toBeInTheDocument();
    const amounts = (await repository.load()).progressEvents.map((event) => event.amount);
    expect(amounts.sort((a, b) => a - b)).toEqual([250, 750]);
  });

  it('offers no way to complete a goal that is already complete', async () => {
    await addMonthlyGoalWithProgress(1000);
    renderApp('/');
    const goal = (await screen.findByRole('heading', { name: 'Emergency fund' })).closest('li')!;
    await vi.waitFor(() => expect(within(goal).getByText('Complete')).toBeInTheDocument());

    await userEvent.click(
      within(goal).getByRole('button', { name: 'Add contribution to Emergency fund' })
    );

    expect(await screen.findByLabelText('Amount')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as completed' })).not.toBeInTheDocument();
  });

  it('adds each contribution on top of what is already saved', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');
    const addContribution = async (value: string) => {
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add contribution to Emergency fund' })
      );
      await userEvent.type(await screen.findByLabelText('Amount'), value);
      await userEvent.click(screen.getByRole('button', { name: 'Add' }));
      await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    };

    await addContribution('250');
    await addContribution('100');

    const goal = screen.getByRole('heading', { name: 'Emergency fund' }).closest('li')!;
    expect(within(goal).getByText('35% complete')).toBeInTheDocument();
    expect((await repository.load()).progressEvents).toHaveLength(2);
  });

  it('starts each contribution from an empty amount', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');
    const openForm = async () => {
      await userEvent.click(
        await screen.findByRole('button', { name: 'Add contribution to Emergency fund' })
      );
      return screen.findByLabelText('Amount');
    };

    await userEvent.type(await openForm(), '999');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await openForm()).toHaveValue('');
  });

  it.each(['-5', '', '0', '1e309'])('rejects the amount "%s" without saving', async (input) => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Add contribution to Emergency fund' })
    );
    await userEvent.click(await screen.findByLabelText('Amount'));
    await userEvent.paste(input);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Enter an amount greater than 0.')).toBeInTheDocument();
    expect((await repository.load()).progressEvents).toEqual([]);
  });
});
