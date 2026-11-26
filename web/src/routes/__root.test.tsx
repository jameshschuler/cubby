import { focusManager } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { repository } from '@/lib/repository';
import { renderApp } from '@/test/render-app';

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

    expect(await screen.findByRole('heading', { name: 'Cubby' })).toBeInTheDocument();
  });

  it('reloads app data when the window regains focus', async () => {
    renderApp('/');
    await screen.findByRole('heading', { name: 'Cubby' });
    // Suspense queries stay fresh for at least a second, so focus only reloads after that.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const load = vi.spyOn(repository, 'load');

    focusManager.setFocused(false);
    focusManager.setFocused(true);

    await vi.waitFor(() => expect(load).toHaveBeenCalled());
  });
});
