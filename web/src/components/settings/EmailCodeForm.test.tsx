import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { EmailCodeForm } from '@/components/settings/EmailCodeForm';

describe('EmailCodeForm', () => {
  it('shows an error and can be tried again when sending fails unexpectedly', async () => {
    const sendCode = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(null);
    render(
      <EmailCodeForm
        sendCode={sendCode}
        verifyCode={vi.fn()}
        verifyLabel="Add email"
        onVerified={vi.fn()}
      />
    );

    await userEvent.type(screen.getByLabelText('Email'), 'alex@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByLabelText('Code')).toBeInTheDocument();
  });

  it('shows an error when finishing up fails after the code is accepted', async () => {
    render(
      <EmailCodeForm
        sendCode={vi.fn().mockResolvedValue(null)}
        verifyCode={vi.fn().mockResolvedValue(null)}
        verifyLabel="Add email"
        onVerified={vi.fn().mockRejectedValue(new Error('offline'))}
      />
    );
    await userEvent.type(screen.getByLabelText('Email'), 'alex@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));

    await userEvent.type(await screen.findByLabelText('Code'), '123456');
    await userEvent.click(screen.getByRole('button', { name: 'Add email' }));

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add email' })).toBeEnabled();
  });

  it('keeps the code field enabled while checking, so it keeps focus', async () => {
    render(
      <EmailCodeForm
        sendCode={vi.fn().mockResolvedValue(null)}
        verifyCode={() => new Promise<string | null>(() => {})}
        verifyLabel="Add email"
        onVerified={vi.fn()}
      />
    );
    await userEvent.type(screen.getByLabelText('Email'), 'alex@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    const code = await screen.findByLabelText('Code');

    await userEvent.type(code, '654321{Enter}');

    expect(await screen.findByRole('button', { name: 'Checking…' })).toBeDisabled();
    expect(code).toBeEnabled();
    expect(code).toHaveAttribute('readonly');
  });
});
