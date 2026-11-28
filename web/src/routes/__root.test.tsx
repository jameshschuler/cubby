import { focusManager } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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

  it('uses a sidebar with settings on wider screens', async () => {
    renderApp('/');

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings'
    );
    expect(screen.getAllByRole('link', { name: 'Settings' })).toHaveLength(1);
  });

  it('uses bottom tabs and a settings button in the Home header on phones', async () => {
    mockPhoneScreen();
    renderApp('/');

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
    expect(within(nav).queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
  });
});
