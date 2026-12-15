import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LoginForm } from '@/components/login/LoginForm';
import { resendCodeDelayMs } from '@/lib/account';
import { supabase } from '@/lib/supabase';
import { existingAccountEmail, testCode } from '@/test/fake-auth';

async function sendCode(email: string) {
  await userEvent.type(screen.getByLabelText('Email'), email);
  await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
}

describe('LoginForm', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows an error and can be tried again when sending fails unexpectedly', async () => {
    vi.spyOn(supabase.auth, 'updateUser').mockRejectedValueOnce(new Error('boom'));
    render(<LoginForm onLoggedIn={vi.fn()} />);

    await sendCode('alex@example.com');

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByLabelText('Code')).toBeInTheDocument();
  });

  it.each([
    ['a new email', 'alex@example.com', false],
    ['an email that already has an account', existingAccountEmail, true],
  ])('logs in with %s', async (_name, email, movesGuestData) => {
    const onLoggedIn = vi.fn().mockResolvedValue(undefined);
    render(<LoginForm onLoggedIn={onLoggedIn} />);
    await sendCode(email);

    await userEvent.type(await screen.findByLabelText('Code'), testCode);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await vi.waitFor(() => expect(onLoggedIn).toHaveBeenCalledOnce());
    const [guestToken] = onLoggedIn.mock.calls[0];
    expect(guestToken !== null).toBe(movesGuestData);
  });

  it('takes only digits, up to the length of a code', async () => {
    render(<LoginForm onLoggedIn={vi.fn()} />);
    await sendCode('alex@example.com');
    const code = await screen.findByLabelText('Code');

    await userEvent.type(code, '12ab34-5678');

    expect(code).toHaveValue('123456');
  });

  it('shows an error when finishing up fails after the code is accepted', async () => {
    render(<LoginForm onLoggedIn={vi.fn().mockRejectedValue(new Error('offline'))} />);
    await sendCode('alex@example.com');

    await userEvent.type(await screen.findByLabelText('Code'), testCode);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('keeps the code field enabled while checking, so it keeps focus', async () => {
    render(<LoginForm onLoggedIn={() => new Promise<void>(() => {})} />);
    await sendCode('alex@example.com');
    const code = await screen.findByLabelText('Code');

    await userEvent.type(code, `${testCode}{Enter}`);

    expect(await screen.findByRole('button', { name: 'Logging in…' })).toBeDisabled();
    expect(code).toBeEnabled();
    expect(code).toHaveAttribute('readonly');
  });

  it('lets a code be sent again after a minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const updateUser = vi.spyOn(supabase.auth, 'updateUser');
    render(<LoginForm onLoggedIn={vi.fn()} />);
    await sendCode('alex@example.com');
    const sendAgain = await screen.findByRole('button', { name: 'Send again' });
    expect(sendAgain).toBeDisabled();

    act(() => vi.advanceTimersByTime(resendCodeDelayMs));
    await userEvent.click(sendAgain);

    await vi.waitFor(() => expect(updateUser).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('button', { name: 'Send again' })).toBeDisabled();
  });
});
