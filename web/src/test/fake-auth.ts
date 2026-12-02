// An in-memory stand-in for Supabase Auth. Codes are always 123456, one account already exists,
// and another email belongs to someone else.
export const testCode = '123456';
export const existingAccountEmail = 'sam@example.com';
export const takenEmail = 'taken@example.com';

interface FakeUser {
  id: string;
  email?: string;
  is_anonymous: boolean;
}

let session: { access_token: string; user: FakeUser } | null = null;
let pendingEmail: string | null = null;

const ok = <T>(data: T) => Promise.resolve({ data, error: null });
const fail = (code: string, message: string) =>
  Promise.resolve({
    data: { session: null, user: null },
    error: { name: 'AuthApiError', code, message },
  });

function startSession(user: FakeUser) {
  session = { access_token: `token-${user.id}`, user };
  return session;
}

export function resetFakeAuth() {
  session = null;
  pendingEmail = null;
}

export const fakeAuth = {
  getSession: () => ok({ session }),
  signInAnonymously: () =>
    ok({ session: startSession({ id: crypto.randomUUID(), is_anonymous: true }) }),
  updateUser: ({ email }: { email: string }) => {
    if (email === takenEmail || email === existingAccountEmail) {
      return fail('email_exists', 'A user with this email address has already been registered');
    }
    pendingEmail = email;
    return ok({ user: session?.user ?? null });
  },
  signInWithOtp: ({ email }: { email: string }) => {
    if (email !== existingAccountEmail) {
      return fail('otp_disabled', 'Signups not allowed for otp');
    }
    return ok({ session: null, user: null });
  },
  verifyOtp: ({ email, token, type }: { email: string; token: string; type: string }) => {
    if (token !== testCode) {
      return fail('otp_expired', 'Token has expired or is invalid');
    }
    if (type === 'email_change' && session && email === pendingEmail) {
      session.user = { ...session.user, email, is_anonymous: false };
      return ok({ session, user: session.user });
    }
    const signedIn = startSession({ id: 'existing-account', email, is_anonymous: false });
    return ok({ session: signedIn, user: signedIn.user });
  },
  signOut: () => {
    session = null;
    return Promise.resolve({ error: null });
  },
};
