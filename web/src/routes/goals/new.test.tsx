import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';
import { mockPhoneScreen } from '@/test/screen-width';

async function chooseOption(field: string, option: string) {
  await userEvent.click(screen.getByLabelText(field));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

async function fillBasics(name: string, target: string) {
  await userEvent.type(await screen.findByLabelText('Account name'), name);
  await userEvent.type(screen.getByLabelText('Target amount'), target);
}

describe('New goal', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('shows what is missing and saves nothing', async () => {
    renderApp('/goals/new');

    await userEvent.click(await screen.findByRole('button', { name: 'Save goal' }));

    expect(screen.getByText('Account name is required.')).toBeInTheDocument();
    expect(screen.getByText('Target amount must be greater than 0.')).toBeInTheDocument();
    expect((await repository.load()).goals).toEqual([]);
  });

  it('limits the name and institution to what the account can store', async () => {
    renderApp('/goals/new');

    expect(await screen.findByLabelText('Account name')).toHaveAttribute('maxlength', '100');
    expect(screen.getByLabelText('Institution')).toHaveAttribute('maxlength', '100');
  });

  it('clears a field error once the field changes', async () => {
    renderApp('/goals/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Save goal' }));

    await userEvent.type(screen.getByLabelText('Account name'), 'E');

    expect(screen.queryByText('Account name is required.')).not.toBeInTheDocument();
    expect(screen.getByText('Target amount must be greater than 0.')).toBeInTheDocument();
  });

  it('creates a recurring goal with a scheduled contribution', async () => {
    renderApp('/goals/new');
    await fillBasics('Brokerage', '$5,200');

    await userEvent.click(screen.getByRole('button', { name: 'Week' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));
    await userEvent.type(screen.getByLabelText('Weekly contribution'), '100');
    await chooseOption('Contribution day', 'Monday');
    await chooseOption('Account type', 'Individual Brokerage');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(await screen.findByRole('heading', { name: 'Brokerage' })).toBeInTheDocument();
    expect(screen.getByText('$100 / week scheduled')).toBeInTheDocument();
    expect((await repository.load()).goals[0]).toMatchObject({
      name: 'Brokerage',
      targetAmount: 5200,
      isRecurring: true,
      period: 'week',
      autoContributionAmount: 100,
      autoContributionDay: '1',
      accountType: 'individual brokerage',
    });
  });

  it('schedules a yearly contribution on a month and day', async () => {
    renderApp('/goals/new');
    await fillBasics('Roth IRA', '7000');

    await userEvent.click(screen.getByRole('button', { name: 'Year' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));
    await userEvent.type(screen.getByLabelText('Yearly contribution'), '7000');
    await chooseOption('Contribution month', 'April');
    await chooseOption('Contribution day of month', '15');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await screen.findByRole('heading', { name: 'Roth IRA' });
    expect((await repository.load()).goals[0]).toMatchObject({
      period: 'year',
      autoContributionDay: '04-15',
    });
  });

  it('lists account types in a fixed order', async () => {
    renderApp('/goals/new');

    await userEvent.click(await screen.findByLabelText('Account type'));
    const options = await screen.findAllByRole('option');

    expect(options.slice(0, 4).map((option) => option.textContent)).toEqual([
      'None',
      'HYSA',
      'Individual Brokerage',
      'Roth IRA',
    ]);
  });

  it('schedules a monthly contribution on a chosen day', async () => {
    renderApp('/goals/new');
    await fillBasics('Emergency fund', '2500');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));
    await userEvent.type(screen.getByLabelText('Monthly contribution'), '200');

    await chooseOption('Contribution day', '20');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await screen.findByRole('heading', { name: 'Emergency fund' });
    expect((await repository.load()).goals[0].autoContributionDay).toBe('20');
  });

  it('only offers days that exist in the chosen month', async () => {
    renderApp('/goals/new');
    await fillBasics('Roth IRA', '7000');
    await userEvent.click(screen.getByRole('button', { name: 'Year' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));

    await chooseOption('Contribution day of month', '31');
    await chooseOption('Contribution month', 'February');

    expect(screen.getByLabelText('Contribution day of month')).toHaveTextContent('29');
    await userEvent.click(screen.getByLabelText('Contribution day of month'));
    expect(await screen.findByRole('option', { name: '29' })).not.toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.getByRole('option', { name: '30' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('option', { name: '31' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('drops schedule errors once the schedule is turned off', async () => {
    renderApp('/goals/new');
    await fillBasics('Emergency fund', '2500');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));
    expect(
      screen.getByText('Scheduled monthly contribution must be greater than 0.')
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'One-time' }));
    await userEvent.click(screen.getByRole('button', { name: 'Recurring' }));

    expect(
      screen.queryByText('Scheduled monthly contribution must be greater than 0.')
    ).not.toBeInTheDocument();
  });

  it('names the goal after the chosen account type', async () => {
    renderApp('/goals/new');
    await screen.findByLabelText('Account type');

    await chooseOption('Account type', 'Roth IRA');
    expect(screen.getByLabelText('Account name')).toHaveValue('Roth IRA');

    await chooseOption('Account type', 'HYSA');
    expect(screen.getByLabelText('Account name')).toHaveValue('HYSA');
  });

  it('keeps a typed name when the account type changes', async () => {
    renderApp('/goals/new');
    await userEvent.type(await screen.findByLabelText('Account name'), 'Rainy day fund');

    await chooseOption('Account type', 'HYSA');

    expect(screen.getByLabelText('Account name')).toHaveValue('Rainy day fund');
  });

  it('checks the scheduled contribution amount', async () => {
    renderApp('/goals/new');
    await fillBasics('Brokerage', '5200');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Add a scheduled contribution' }));

    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(
      screen.getByText('Scheduled monthly contribution must be greater than 0.')
    ).toBeInTheDocument();
  });

  it('creates a one-time goal without scheduling', async () => {
    renderApp('/goals/new');
    await fillBasics('New laptop', '1800');

    await userEvent.click(screen.getByRole('button', { name: 'One-time' }));

    expect(screen.queryByText('Scheduling')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Institution'), 'Ally');
    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    expect(await screen.findByRole('heading', { name: 'New laptop' })).toBeInTheDocument();
    expect((await repository.load()).goals[0]).toMatchObject({
      isRecurring: false,
      institution: 'Ally',
      autoContributionAmount: undefined,
    });
  });
});

describe('New goal on a phone', () => {
  let screenWidth: ReturnType<typeof mockPhoneScreen>;

  beforeEach(async () => {
    await repository.reset();
    screenWidth = mockPhoneScreen();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the form in a drawer over the goals list', async () => {
    renderApp('/goals/new');

    const drawer = await screen.findByRole('dialog', { name: 'New goal' });
    expect(within(drawer).getByLabelText('Account name')).toBeInTheDocument();
  });

  it('returns to the goals list when cancelled', async () => {
    const { router } = renderApp('/goals/new');

    await userEvent.click(await screen.findByRole('link', { name: 'Cancel' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/goals'));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('saves the goal and closes the drawer', async () => {
    renderApp('/goals/new');
    await fillBasics('Emergency fund', '2500');

    await userEvent.click(screen.getByRole('button', { name: 'Save goal' }));

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Emergency fund' })).toBeInTheDocument();
  });

  it('keeps what was typed when the screen widens past the phone layout', async () => {
    renderApp('/goals/new');
    await userEvent.type(await screen.findByLabelText('Account name'), 'Emergency fund');

    screenWidth.widen();

    expect(await screen.findByRole('heading', { name: 'New goal' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Account name')).toHaveValue('Emergency fund');
  });
});
