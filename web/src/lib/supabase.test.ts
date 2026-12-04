import { AuthApiError, AuthRetryableFetchError, type Session } from '@supabase/supabase-js';

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
  updateUser: vi.fn(),
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock('@supabase/supabase-js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@supabase/supabase-js')>()),
  createClient: () => ({ auth }),
}));

const { ensureSession, loginErrorMessage, logOut, sendLoginCode, verifyLoginCode } =
  await import('@/lib/supabase');

const session = { access_token: 'token-123' } as Session;

beforeEach(() => {
  vi.resetAllMocks();
  auth.getSession.mockResolvedValue({ data: { session: null } });
});

describe('ensureSession', () => {
  it('returns the stored session without signing in', async () => {
    auth.getSession.mockResolvedValue({ data: { session } });

    await expect(ensureSession()).resolves.toBe(session);
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('signs in anonymously when there is no session', async () => {
    auth.signInAnonymously.mockResolvedValue({ data: { session }, error: null });

    await expect(ensureSession()).resolves.toBe(session);
  });

  it('signs in only once for concurrent callers', async () => {
    auth.signInAnonymously.mockResolvedValue({ data: { session }, error: null });

    const results = await Promise.all([ensureSession(), ensureSession()]);

    expect(results).toEqual([session, session]);
    expect(auth.getSession).toHaveBeenCalledTimes(1);
    expect(auth.signInAnonymously).toHaveBeenCalledTimes(1);
  });

  it("keeps the user's session when it can't refresh offline", async () => {
    const error = new AuthRetryableFetchError('Failed to fetch', 0);
    auth.getSession.mockResolvedValue({ data: { session: null }, error });

    await expect(ensureSession()).rejects.toBe(error);
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it('signs in again when the stored session was rejected', async () => {
    auth.getSession.mockResolvedValue({
      data: { session: null },
      error: new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found'),
    });
    auth.signInAnonymously.mockResolvedValue({ data: { session }, error: null });

    await expect(ensureSession()).resolves.toBe(session);
  });

  it('throws when anonymous sign-in fails', async () => {
    const error = new Error('Anonymous sign-ins are disabled');
    auth.signInAnonymously.mockResolvedValue({ data: { session: null }, error });

    await expect(ensureSession()).rejects.toBe(error);
  });

  it('tries again after a failed sign-in', async () => {
    auth.signInAnonymously
      .mockResolvedValueOnce({ data: { session: null }, error: new Error('offline') })
      .mockResolvedValueOnce({ data: { session }, error: null });

    await expect(ensureSession()).rejects.toThrow('offline');
    await expect(ensureSession()).resolves.toBe(session);
  });

  it('throws when sign-in returns no session', async () => {
    auth.signInAnonymously.mockResolvedValue({ data: { session: null }, error: null });

    await expect(ensureSession()).rejects.toThrow('Anonymous sign-in returned no session');
  });
});

describe('logOut', () => {
  it('logs out only this device', async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await logOut();

    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('throws when Supabase fails', async () => {
    const error = new AuthApiError('Session not found', 500, 'unexpected_failure');
    auth.signOut.mockResolvedValue({ error });

    await expect(logOut()).rejects.toBe(error);
  });
});

describe('sendLoginCode', () => {
  beforeEach(() => {
    auth.getSession.mockResolvedValue({ data: { session } });
  });

  it('adds a new email to the guest', async () => {
    auth.updateUser.mockResolvedValue({ error: null });

    await expect(sendLoginCode('alex@example.com')).resolves.toEqual({
      email: 'alex@example.com',
      path: 'new-email',
    });
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it('sends a code for the account when the email already has one', async () => {
    auth.updateUser.mockResolvedValue({
      error: new AuthApiError('already registered', 422, 'email_exists'),
    });
    auth.signInWithOtp.mockResolvedValue({ error: null });

    await expect(sendLoginCode('sam@example.com')).resolves.toEqual({
      email: 'sam@example.com',
      path: 'existing-account',
    });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'sam@example.com',
      options: { shouldCreateUser: false },
    });
  });

  it('throws other errors without trying the account', async () => {
    const error = new AuthApiError('slow down', 429, 'over_email_send_rate_limit');
    auth.updateUser.mockResolvedValue({ error });

    await expect(sendLoginCode('alex@example.com')).rejects.toBe(error);
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("throws when the account's code can't be sent", async () => {
    const error = new AuthApiError('slow down', 429, 'over_email_send_rate_limit');
    auth.updateUser.mockResolvedValue({
      error: new AuthApiError('already registered', 422, 'email_exists'),
    });
    auth.signInWithOtp.mockResolvedValue({ error });

    await expect(sendLoginCode('sam@example.com')).rejects.toBe(error);
  });
});

describe('verifyLoginCode', () => {
  beforeEach(() => {
    auth.getSession.mockResolvedValue({ data: { session } });
  });

  it('checks a new email as an email change and has nothing to move', async () => {
    auth.verifyOtp.mockResolvedValue({ error: null });

    await expect(
      verifyLoginCode({ email: 'alex@example.com', path: 'new-email' }, '123456')
    ).resolves.toBeNull();
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      email: 'alex@example.com',
      token: '123456',
      type: 'email_change',
    });
  });

  it("returns the guest's token, read before the code replaces the session", async () => {
    auth.verifyOtp.mockResolvedValue({ error: null });

    await expect(
      verifyLoginCode({ email: 'sam@example.com', path: 'existing-account' }, '123456')
    ).resolves.toBe('token-123');
    expect(auth.verifyOtp).toHaveBeenCalledWith(expect.objectContaining({ type: 'email' }));
    expect(auth.getSession.mock.invocationCallOrder[0]).toBeLessThan(
      auth.verifyOtp.mock.invocationCallOrder[0]
    );
  });

  it('throws a wrong code', async () => {
    const error = new AuthApiError('expired', 403, 'otp_expired');
    auth.verifyOtp.mockResolvedValue({ error });

    await expect(
      verifyLoginCode({ email: 'alex@example.com', path: 'new-email' }, '000000')
    ).rejects.toBe(error);
  });
});

describe('loginErrorMessage', () => {
  it.each([
    [
      new AuthApiError('expired', 403, 'otp_expired'),
      'That code is wrong or has expired. Check it, or send a new one.',
    ],
    [
      new AuthApiError('slow down', 429, 'over_email_send_rate_limit'),
      'Too many tries. Wait a few minutes and try again.',
    ],
    [
      new AuthApiError('Email address is invalid', 400, 'email_address_invalid'),
      'Email address is invalid',
    ],
    [
      new AuthRetryableFetchError('Failed to fetch', 0),
      "Couldn't reach Cubby. Check your connection and try again.",
    ],
    [
      new AuthRetryableFetchError('Error sending email change email', 500),
      'Error sending email change email',
    ],
    [new Error('boom'), 'Something went wrong. Try again.'],
  ])('explains %o', (error, message) => {
    expect(loginErrorMessage(error)).toBe(message);
  });
});
