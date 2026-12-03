import { onlineManager } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { offlineCopy } from '@/lib/offline-copy';
import { repository } from '@/lib/repository';
import { getExportFileName } from '@/lib/settings';
import { fakeApiFetch } from '@/test/fake-api';
import { existingAccountEmail, testCode } from '@/test/fake-auth';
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

  async function openLogin() {
    await userEvent.click(await screen.findByRole('link', { name: 'Log in' }));
  }

  async function sendCode(email: string) {
    await userEvent.type(await screen.findByLabelText('Email'), email);
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
  }

  async function enterCode(code: string) {
    await userEvent.type(await screen.findByLabelText('Code'), code);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
  }

  function addGuestGoal() {
    return repository.addGoal({
      name: 'Guest goal',
      institution: '',
      targetAmount: 100,
      isRecurring: true,
      period: 'month',
    });
  }

  it('shows a log in link while offline', async () => {
    await repository.load();
    onlineManager.setOnline(false);

    renderApp('/settings');

    expect(await screen.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('has no account section for a guest', async () => {
    renderApp('/settings');

    expect(await screen.findByRole('heading', { name: 'Savings' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Account' })).not.toBeInTheDocument();
  });

  it('logs in with a new email and keeps the guest goals', async () => {
    await addGuestGoal();
    const { router } = renderApp('/settings');
    await openLogin();

    await sendCode('alex@example.com');
    expect(await screen.findByText('We sent a code to alex@example.com.')).toBeInTheDocument();
    await enterCode(testCode);

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect((await repository.load()).goals).toHaveLength(1);
    await router.navigate({ to: '/settings' });
    expect(await screen.findByText('Logged in as alex@example.com')).toBeInTheDocument();
  });

  it('says when a code is wrong', async () => {
    renderApp('/settings');
    await openLogin();

    await sendCode('alex@example.com');
    await enterCode('654321');

    expect(
      await screen.findByText('That code is wrong or has expired. Check it, or send a new one.')
    ).toBeInTheDocument();
  });

  it('checks the email and code before sending them', async () => {
    renderApp('/settings');
    await openLogin();

    await sendCode('alex');
    expect(screen.getByText('Enter an email address.')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Email'));
    await sendCode('alex@example.com');
    await enterCode('12');
    expect(screen.getByText('Enter the code from the email.')).toBeInTheDocument();
  });

  it('logs into an existing account and brings the guest goals along', async () => {
    await addGuestGoal();
    const { router } = renderApp('/settings');
    await openLogin();

    await sendCode(existingAccountEmail);
    await enterCode(testCode);

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('Guest goal')).toBeInTheDocument();
    await router.navigate({ to: '/settings' });
    expect(await screen.findByText(`Logged in as ${existingAccountEmail}`)).toBeInTheDocument();
  });

  it('offers to try again when the guest goals fail to move', async () => {
    await addGuestGoal();
    let failures = 1;
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      if (input.toString().endsWith('/me/merge') && failures-- > 0) {
        return Promise.resolve(
          Response.json({ error: 'could not verify session' }, { status: 502 })
        );
      }
      return fakeApiFetch(input, init);
    });
    const { router } = renderApp('/settings');
    await openLogin();
    await sendCode(existingAccountEmail);
    await enterCode(testCode);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "You're logged in, but your guest goals didn't move: could not verify session"
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('Guest goal')).toBeInTheDocument();
  });

  it('does not say the goals failed to move when only clearing this device fails', async () => {
    await addGuestGoal();
    vi.spyOn(offlineCopy, 'clear').mockRejectedValueOnce(new Error('storage is full'));
    renderApp('/settings');
    await openLogin();
    await sendCode(existingAccountEmail);
    await enterCode(testCode);

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
    expect(screen.queryByText(/guest goals didn't move/)).not.toBeInTheDocument();
  });

  it('can skip moving the guest goals', async () => {
    await addGuestGoal();
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
      input.toString().endsWith('/me/merge')
        ? Promise.resolve(Response.json({ error: 'internal server error' }, { status: 500 }))
        : fakeApiFetch(input, init)
    );
    const { router } = renderApp('/settings');
    await openLogin();
    await sendCode(existingAccountEmail);
    await enterCode(testCode);

    await userEvent.click(await screen.findByRole('button', { name: 'Skip' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.queryByText('Guest goal')).not.toBeInTheDocument();
  });

  it('logs out to the login page and starts again as a guest', async () => {
    await repository.addGoal({
      name: 'Rainy day fund',
      institution: '',
      targetAmount: 100,
      isRecurring: false,
      period: 'month',
    });
    const { router } = renderApp('/settings');
    await openLogin();
    await sendCode('alex@example.com');
    await enterCode(testCode);
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));
    await router.navigate({ to: '/settings' });

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(await screen.findByLabelText('Email')).toBeInTheDocument();
    await router.navigate({ to: '/' });
    expect(await screen.findByText('Welcome to Cubby')).toBeInTheDocument();
    expect(screen.queryByText('Rainy day fund')).not.toBeInTheDocument();
  });

  it('sends someone already logged in from the login page to settings', async () => {
    const { router } = renderApp('/settings');
    await openLogin();
    await sendCode('alex@example.com');
    await enterCode(testCode);
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'));

    await router.navigate({ to: '/login' });

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/settings'));
  });
});
