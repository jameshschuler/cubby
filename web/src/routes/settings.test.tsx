import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { repository } from '@/lib/repository';
import { getExportFileName } from '@/lib/settings';
import { renderApp } from '@/test/render-app';

async function openDialog(button: string) {
  await userEvent.click(await screen.findByRole('button', { name: button }));
  return screen.findByRole('dialog');
}

describe('Settings', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('summarizes income and the savings target', async () => {
    renderApp('/settings');

    expect(await screen.findByText('Not set')).toBeInTheDocument();
    expect(screen.getByText('15% savings rate')).toBeInTheDocument();
  });

  it('saves income and previews it per month and year', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Edit income');

    await userEvent.type(within(dialog).getByLabelText('Amount'), '5000');
    expect(within(dialog).getByText('$5,000 a month · $60,000 a year')).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Yearly' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save income' }));

    expect(await screen.findByText('$5,000 · Yearly')).toBeInTheDocument();
    expect((await repository.load()).settings).toMatchObject({
      incomeAmount: 5000,
      incomeFrequency: 'yearly',
    });
  });

  it('rejects a negative income', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Edit income');

    await userEvent.type(within(dialog).getByLabelText('Amount'), '-10');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save income' }));

    expect(within(dialog).getByText('Enter an income of 0 or more.')).toBeInTheDocument();
    expect((await repository.load()).settings.incomeAmount).toBe(0);
  });

  it('keeps the savings rate between 0 and 100', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Edit savings target');
    const rate = within(dialog).getByLabelText('Percent of income');

    await userEvent.clear(rate);
    await userEvent.type(rate, '120');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save target' }));
    expect(within(dialog).getByText('Use a savings rate between 0 and 100.')).toBeInTheDocument();

    await userEvent.clear(rate);
    await userEvent.type(rate, '25');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save target' }));

    expect(await screen.findByText('25% savings rate')).toBeInTheDocument();
  });

  it('switches to a yearly savings goal', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Edit savings target');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Yearly goal' }));
    await userEvent.type(within(dialog).getByLabelText('Yearly savings goal'), '12000');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save target' }));

    expect(await screen.findByText('$12,000 yearly goal')).toBeInTheDocument();
    expect((await repository.load()).settings).toMatchObject({
      savingsTargetMode: 'yearly-goal',
      yearlySavingsGoalAmount: 12000,
      targetSavingsRate: 0.15,
    });
  });

  it('exports all app data as a dated JSON file', async () => {
    await repository.updateSettings({ incomeAmount: 4200 });
    const createObjectURL = vi.spyOn(URL, 'createObjectURL');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderApp('/settings');

    await userEvent.click(await screen.findByRole('button', { name: 'Export JSON' }));

    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe(getExportFileName(new Date()));
    const exported = JSON.parse(await (createObjectURL.mock.calls[0][0] as Blob).text());
    expect(exported).toEqual(await repository.load());
  });

  it('erases all data after confirming and returns home', async () => {
    await repository.addGoal({
      name: 'Emergency fund',
      nickname: '',
      origin: '',
      targetAmount: 1000,
      isRecurring: false,
      recurringState: 'month',
    });
    renderApp('/settings');

    await userEvent.click(await screen.findByRole('button', { name: 'Erase' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Erase all data' }));

    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect((await repository.load()).goals).toEqual([]);
  });

  it('keeps a fractional savings rate when saved unchanged', async () => {
    await repository.updateSettings({ targetSavingsRate: 0.125 });
    renderApp('/settings');
    const dialog = await openDialog('Edit savings target');

    expect(within(dialog).getByLabelText('Percent of income')).toHaveValue('12.5');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save target' }));

    expect(await screen.findByText('13% savings rate')).toBeInTheDocument();
    expect((await repository.load()).settings.targetSavingsRate).toBe(0.125);
  });

  it('rejects a blank income', async () => {
    await repository.updateSettings({ incomeAmount: 5000 });
    renderApp('/settings');
    const dialog = await openDialog('Edit income');

    await userEvent.clear(within(dialog).getByLabelText('Amount'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save income' }));

    expect(within(dialog).getByText('Enter an income of 0 or more.')).toBeInTheDocument();
    expect((await repository.load()).settings.incomeAmount).toBe(5000);
  });

  it('cannot be cancelled while erasing', async () => {
    let finishReset: () => void = () => {};
    const reset = repository.reset;
    vi.spyOn(repository, 'reset').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishReset = () => resolve(reset());
        })
    );
    renderApp('/settings');

    await userEvent.click(await screen.findByRole('button', { name: 'Erase' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Erase all data' }));

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    finishReset();
    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
  });
});
