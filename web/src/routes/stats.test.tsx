import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { GoalInput } from '@/lib/repository';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

const oneTimeGoal = (name: string): GoalInput => ({
  name,
  institution: '',
  targetAmount: 5000,
  isRecurring: false,
  period: 'month',
});

async function logProgress(goalId: string, amount: number, year: number, month: number) {
  await repository.addProgress({
    goalId,
    amount,
    view: 'month',
    anchorDate: new Date(year, month, 15),
  });
}

async function seedStats() {
  await repository.addGoal(oneTimeGoal('Emergency fund'));
  await repository.addGoal(oneTimeGoal('Vacation'));
  const [vacation, fund] = (await repository.load()).goals;
  await logProgress(fund.id, 300, 2024, 5);
  await logProgress(fund.id, 200, 2025, 0);
  await logProgress(fund.id, 400, 2025, 2);
  await logProgress(vacation.id, 100, 2025, 2);
  return { fund, vacation };
}

describe('Stats', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('explains how to get stats when there is no data', async () => {
    renderApp('/stats');

    expect(await screen.findByText('No stats yet')).toBeInTheDocument();
  });

  it('shows totals for all goals in the latest year', async () => {
    await seedStats();
    renderApp('/stats');

    const allTime = await screen.findByText('All-time savings');
    await vi.waitFor(() => expect(allTime.parentElement).toHaveTextContent('$1,000'));
    expect(screen.getByText('Saved in 2025').parentElement).toHaveTextContent('$700');
  });

  it('switches years from the year list', async () => {
    await seedStats();
    renderApp('/stats');

    await userEvent.click(await screen.findByRole('button', { name: '2024, $300' }));

    expect(screen.getByText('Saved in 2024')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2024, $300' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('narrows the stats to one goal', async () => {
    await seedStats();
    renderApp('/stats');

    await userEvent.click(await screen.findByLabelText('Goal'));
    await userEvent.click(await screen.findByRole('option', { name: 'Vacation' }));

    expect(screen.getByRole('heading', { name: 'Vacation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2025, $100' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /2024/ })).not.toBeInTheDocument();
  });

  it('lists each month in the table view', async () => {
    await seedStats();
    renderApp('/stats');

    await userEvent.click(await screen.findByRole('tab', { name: 'Table' }));

    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(12);
    expect(within(table).getByRole('row', { name: 'March $500' })).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: 'February $0' })).toBeInTheDocument();
  });

  it('summarizes the best and weakest months', async () => {
    await seedStats();
    renderApp('/stats');

    const best = (await screen.findByText('Best')).parentElement!;
    expect(best).toHaveTextContent('$500March');
    expect(screen.getByText('Weakest').parentElement).toHaveTextContent('$200January');
  });

  it('shows recent contributions with goal names, including deleted goals', async () => {
    const { vacation } = await seedStats();
    await repository.deleteGoal({ goalId: vacation.id, removeAssociatedData: false });
    renderApp('/stats');

    const history = (await screen.findByText('Recent contributions in 2025')).closest(
      '[data-slot=card]'
    ) as HTMLElement;
    expect(within(history).getAllByRole('listitem')).toHaveLength(3);
    expect(within(history).getByText('Deleted goal')).toBeInTheDocument();
    expect(within(history).getAllByText('Emergency fund')).toHaveLength(2);
  });

  it('shows the savings rate once income is set', async () => {
    await seedStats();
    await repository.updateSettings({ incomeAmount: 1000, incomeFrequency: 'monthly' });
    renderApp('/stats');

    expect(await screen.findByText('Savings rate in 2025')).toBeInTheDocument();
    expect(screen.getByText('6%')).toBeInTheDocument();
    expect(screen.getByText('$700 of $1,800')).toBeInTheDocument();
  });

  it('says when nothing has been logged yet', async () => {
    await repository.addGoal(oneTimeGoal('New laptop'));
    renderApp('/stats');

    expect(await screen.findByText('No contributions logged yet.')).toBeInTheDocument();
  });

  it('says when the selected goal has no contributions', async () => {
    await seedStats();
    await repository.addGoal(oneTimeGoal('New laptop'));
    renderApp('/stats');

    await userEvent.click(await screen.findByLabelText('Goal'));
    await userEvent.click(await screen.findByRole('option', { name: 'New laptop' }));

    expect(screen.getByText('No contributions logged for this goal yet.')).toBeInTheDocument();
  });
});
