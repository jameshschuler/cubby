import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { offlineCopy } from '@/lib/offline-copy';
import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';
import { mockPhoneScreen } from '@/test/screen-width';

describe('root layout', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('moves between tabs', async () => {
    renderApp('/');

    await userEvent.click(await screen.findByRole('link', { name: 'Stats' }));

    expect(await screen.findByRole('heading', { name: 'Stats' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Stats' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows an error with a retry when saved data cannot be loaded', async () => {
    vi.spyOn(repository, 'load').mockRejectedValueOnce(new Error('storage unavailable'));
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent("Cubby couldn't load your data");

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
  });

  it('reloads app data when the window regains focus', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Home' });
    // Suspense queries stay fresh for at least a second, so focus only reloads after that.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const load = vi.spyOn(repository, 'load');

    focusManager.setFocused(false);
    focusManager.setFocused(true);

    await vi.waitFor(() => expect(load).toHaveBeenCalled());
  });

  it('uses a sidebar with log in and settings on wider screens', async () => {
    renderApp('/');

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings'
    );
    expect(screen.getAllByRole('link', { name: 'Settings' })).toHaveLength(1);
    expect(await within(nav).findByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login'
    );
  });

  it('uses bottom tabs and log in and settings in the Home header on phones', async () => {
    mockPhoneScreen();
    renderApp('/');

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
    expect(await screen.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  describe('while the API wakes up', () => {
    beforeEach(async () => {
      await repository.addGoal({
        name: 'Emergency fund',
        institution: 'Ally',
        targetAmount: 2500,
        isRecurring: true,
        period: 'month',
      });
      const loaded = await repository.load();
      await vi.waitFor(async () => expect(await offlineCopy.read()).toEqual(loaded));
    });

    it('shows the last loaded goals while it gets the latest', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => new Promise<Response>(() => {}))
      );

      renderApp('/');

      expect(await screen.findByRole('heading', { name: 'Emergency fund' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Getting your latest goals');
    });

    it('swaps in the latest goals once they load', async () => {
      await repository.addGoal({
        name: 'New car',
        institution: 'Ally',
        targetAmount: 8000,
        isRecurring: true,
        period: 'month',
      });

      renderApp('/');

      expect(await screen.findByRole('heading', { name: 'New car' })).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('says when the latest goals fail to load and retries', async () => {
      vi.spyOn(repository, 'load').mockRejectedValueOnce(new Error('internal server error'));

      renderApp('/');

      expect(await screen.findByText(/Cubby couldn't load your latest goals/)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Emergency fund' })).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

      await vi.waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    });
  });

  describe('offline', () => {
    afterEach(() => {
      onlineManager.setOnline(true);
    });

    it('shows the last loaded goals read-only', async () => {
      await repository.addGoal({
        name: 'Emergency fund',
        institution: 'Ally',
        targetAmount: 2500,
        isRecurring: true,
        period: 'month',
      });
      await repository.load();
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      onlineManager.setOnline(false);

      renderApp('/');

      expect(await screen.findByRole('heading', { name: 'Emergency fund' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent("You're offline");
    });

    it('hides the offline notice once back online', async () => {
      onlineManager.setOnline(false);
      renderApp('/');
      expect(await screen.findByText(/You're offline/)).toBeInTheDocument();

      act(() => onlineManager.setOnline(true));

      expect(screen.queryByText(/You're offline/)).not.toBeInTheDocument();
    });
  });
});
