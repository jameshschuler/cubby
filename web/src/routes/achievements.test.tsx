import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { achievements } from '@/components/achievements/achievement-constants';
import { offlineCopy } from '@/lib/offline-copy';
import type { GoalInput } from '@/lib/repository';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';
import { mockPhoneScreen } from '@/test/screen-width';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  institution: '',
  targetAmount: 1000,
  isRecurring: false,
  period: 'month',
};

function achievementCard(title: string) {
  return screen.getByRole('heading', { name: title }).closest('li')!;
}

describe('Achievements', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows progress and which achievements are earned', async () => {
    await repository.addGoal(goalInput);
    renderApp('/achievements');

    expect(await screen.findByText(`1 of ${achievements.length}`)).toBeInTheDocument();
    expect(within(achievementCard('First Goal')).getByText('Earned')).toBeInTheDocument();
    expect(within(achievementCard('First Deposit')).getByText('Locked')).toBeInTheDocument();
  });

  it('hides secret achievements until they are earned', async () => {
    renderApp('/achievements');

    expect(await screen.findAllByRole('heading', { name: 'Hidden achievement' })).not.toHaveLength(
      0
    );
    expect(screen.queryByRole('heading', { name: 'Boop' })).not.toBeInTheDocument();
  });

  it('reveals a secret achievement once earned', async () => {
    await repository.registerLogoTap();
    renderApp('/achievements');

    await screen.findByRole('heading', { name: 'Boop' });
    expect(within(achievementCard('Boop')).getByText('Earned')).toBeInTheDocument();
  });

  it('announces a newly unlocked achievement and links to it', async () => {
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Cubby logo' }));

    expect(await screen.findByText('Achievement unlocked')).toBeInTheDocument();
    expect(screen.getByText('Boop')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'View' }));

    expect(await screen.findByRole('heading', { name: 'Achievements' })).toBeInTheDocument();
  });

  it('unlocks the logo achievement from the Home header on phones', async () => {
    mockPhoneScreen();
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Cubby logo' }));

    expect(await screen.findByText('Achievement unlocked')).toBeInTheDocument();
  });

  it('does not announce achievements that were already earned', async () => {
    await repository.addGoal(goalInput);
    renderApp('/');

    await screen.findByRole('heading', { name: 'Home' });

    expect(screen.queryByText('Achievement unlocked')).not.toBeInTheDocument();
  });

  it('does not announce achievements earned since the saved copy', async () => {
    const copy = await repository.load();
    await vi.waitFor(async () => expect(await offlineCopy.read()).toEqual(copy));
    await repository.addGoal({ ...goalInput, isRecurring: true });
    renderApp('/');

    expect(await screen.findByRole('heading', { name: goalInput.name })).toBeInTheDocument();

    expect(screen.queryByText('Achievement unlocked')).not.toBeInTheDocument();
  });
});
