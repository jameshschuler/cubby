import { AuthApiError, AuthRetryableFetchError, type Session } from '@supabase/supabase-js';

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  signInAnonymously: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('@supabase/supabase-js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@supabase/supabase-js')>()),
  createClient: () => ({ auth }),
}));

const { ensureSession, signOut } = await import('@/lib/supabase');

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

describe('signOut', () => {
  it('signs out only this device', async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await expect(signOut()).resolves.toBeNull();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});
