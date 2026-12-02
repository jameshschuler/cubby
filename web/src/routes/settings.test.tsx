import { onlineManager } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { repository } from '@/lib/repository';
import { getExportFileName } from '@/lib/settings';
import { existingAccountEmail, takenEmail, testCode } from '@/test/fake-auth';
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
      institution: '',
      targetAmount: 1000,
      isRecurring: false,
      period: 'month',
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

describe('Settings account', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  async function sendCode(dialog: HTMLElement, email: string) {
    await userEvent.type(within(dialog).getByLabelText('Email'), email);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send code' }));
  }

  async function enterCode(dialog: HTMLElement, code: string, button: string) {
    await userEvent.type(await within(dialog).findByLabelText('Code'), code);
    await userEvent.click(within(dialog).getByRole('button', { name: button }));
  }

  it('opens while offline', async () => {
    await repository.load();
    onlineManager.setOnline(false);

    renderApp('/settings');

    expect(await screen.findByRole('button', { name: 'Add email' })).toBeInTheDocument();
  });

  it('adds an email to a guest account and keeps its goals', async () => {
    await repository.addGoal({
      name: 'Emergency fund',
      institution: 'Ally',
      targetAmount: 2500,
      isRecurring: true,
      period: 'month',
    });
    renderApp('/settings');
    const dialog = await openDialog('Add email');

    await sendCode(dialog, 'alex@example.com');
    expect(
      await within(dialog).findByText('We sent a code to alex@example.com.')
    ).toBeInTheDocument();
    await enterCode(dialog, testCode, 'Add email');

    expect(await screen.findByText('Signed in as alex@example.com')).toBeInTheDocument();
    expect((await repository.load()).goals).toHaveLength(1);
  });

  it('says when a code is wrong', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Add email');

    await sendCode(dialog, 'alex@example.com');
    await enterCode(dialog, '654321', 'Add email');

    expect(
      await within(dialog).findByText(
        'That code is wrong or has expired. Check it, or send a new one.'
      )
    ).toBeInTheDocument();
  });

  it('checks the email and code before sending them', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Add email');

    await sendCode(dialog, 'alex');
    expect(within(dialog).getByText('Enter an email address.')).toBeInTheDocument();

    await userEvent.clear(within(dialog).getByLabelText('Email'));
    await sendCode(dialog, 'alex@example.com');
    await enterCode(dialog, '12', 'Add email');
    expect(within(dialog).getByText('Enter the code from the email.')).toBeInTheDocument();
  });

  it('points to signing in when the email already has an account', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Add email');

    await sendCode(dialog, takenEmail);

    expect(
      await within(dialog).findByText('That email already has an account. Sign in with it instead.')
    ).toBeInTheDocument();
  });

  it('signs in to an existing account and starts again from Home', async () => {
    await repository.addGoal({
      name: 'Guest goal',
      institution: '',
      targetAmount: 100,
      isRecurring: false,
      period: 'month',
    });
    const { router } = renderApp('/settings');
    const dialog = await openDialog('Sign in');
    expect(dialog).toHaveTextContent("Goals you made here as a guest won't move to your account.");

    await sendCode(dialog, existingAccountEmail);
    await enterCode(dialog, testCode, 'Sign in');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.queryByText('Guest goal')).not.toBeInTheDocument();
    await router.navigate({ to: '/settings' });
    expect(await screen.findByText(`Signed in as ${existingAccountEmail}`)).toBeInTheDocument();
  });

  it('says when no account uses the email', async () => {
    renderApp('/settings');
    const dialog = await openDialog('Sign in');

    await sendCode(dialog, 'nobody@example.com');

    expect(
      await within(dialog).findByText(
        'No account uses that email. Add it to this guest account instead.'
      )
    ).toBeInTheDocument();
  });

  it('signs out and starts again as a guest', async () => {
    await repository.addGoal({
      name: 'Rainy day fund',
      institution: '',
      targetAmount: 100,
      isRecurring: false,
      period: 'month',
    });
    const { router } = renderApp('/settings');
    const dialog = await openDialog('Add email');
    await sendCode(dialog, 'alex@example.com');
    await enterCode(dialog, testCode, 'Add email');

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.queryByText('Rainy day fund')).not.toBeInTheDocument();
    await router.navigate({ to: '/settings' });
    expect(await screen.findByRole('button', { name: 'Add email' })).toBeInTheDocument();
  });
});
