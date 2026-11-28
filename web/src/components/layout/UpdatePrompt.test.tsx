import { render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import userEvent from '@testing-library/user-event';

import { UpdatePrompt } from '@/components/layout/UpdatePrompt';
import { Toaster } from '@/components/ui/sonner';

const pwa = vi.hoisted(() => ({
  needRefresh: false,
  updateServiceWorker: vi.fn(),
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [pwa.needRefresh, vi.fn()],
    offlineReady: [false, vi.fn()],
    updateServiceWorker: pwa.updateServiceWorker,
  }),
}));

function renderPrompt() {
  render(
    <StrictMode>
      <UpdatePrompt />
      <Toaster />
    </StrictMode>
  );
}

describe('UpdatePrompt', () => {
  it('stays quiet while the app is up to date', () => {
    pwa.needRefresh = false;
    renderPrompt();

    expect(screen.queryByText('A new version of Cubby is ready')).not.toBeInTheDocument();
  });

  it('offers to reload into a new version', async () => {
    pwa.needRefresh = true;
    renderPrompt();

    expect(await screen.findAllByText('A new version of Cubby is ready')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));

    expect(pwa.updateServiceWorker).toHaveBeenCalledWith(true);
  });
});
