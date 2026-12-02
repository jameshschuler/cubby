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

  it('updates a contribution for the period', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Update contribution for Emergency fund' })
    );
    const amount = await screen.findByLabelText('Amount');
    await userEvent.clear(amount);
    await userEvent.type(amount, '250');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const goal = screen.getByRole('heading', { name: 'Emergency fund' }).closest('li')!;
    expect(within(goal).getByText('25% complete')).toBeInTheDocument();
  });

  it('starts each contribution update from the saved amount', async () => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');
    const openForm = async () => {
      await userEvent.click(
        await screen.findByRole('button', { name: 'Update contribution for Emergency fund' })
      );
      return screen.findByLabelText('Amount');
    };

    await userEvent.type(await openForm(), '999');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(await openForm()).toHaveValue('0');
  });

  it.each(['-5', '', '1e309'])('rejects the amount "%s" without saving', async (input) => {
    await repository.addGoal(monthlyGoal);
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Update contribution for Emergency fund' })
    );
    const amount = await screen.findByLabelText('Amount');
    await userEvent.clear(amount);
    await userEvent.paste(input);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Enter an amount of 0 or more.')).toBeInTheDocument();
    expect((await repository.load()).progressEvents).toEqual([]);
  });
});
