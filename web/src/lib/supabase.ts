import {
  type AuthError,
  createClient,
  isAuthRetryableFetchError,
  type Session,
} from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

let pending: Promise<Session> | null = null;

// Shared, so requests made at once wait on one anonymous sign-in instead of each starting one.
export function ensureSession(): Promise<Session> {
  pending ??= storedOrAnonymousSession().finally(() => {
    pending = null;
  });
  return pending;
}

async function storedOrAnonymousSession(): Promise<Session> {
  const { data, error: sessionError } = await supabase.auth.getSession();
  // A stored session that couldn't refresh over the network is still the user's. Signing in
  // again would make a new anonymous user with none of their data.
  if (sessionError && isAuthRetryableFetchError(sessionError)) {
    throw sessionError;
  }
  if (data.session) {
    return data.session;
  }
  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error) {
    throw error;
  }
  if (!signIn.session) {
    throw new Error('Anonymous sign-in returned no session');
  }
  return signIn.session;
}

export interface Account {
  email: string | null;
  isGuest: boolean;
}

export async function getAccount(): Promise<Account> {
  const { user } = await ensureSession();
  return { email: user.email ?? null, isGuest: user.is_anonymous ?? false };
}

const authErrorMessages: Record<string, string> = {
  email_exists: 'That email already has an account. Sign in with it instead.',
  otp_disabled: 'No account uses that email. Add it to this guest account instead.',
  otp_expired: 'That code is wrong or has expired. Check it, or send a new one.',
};

function authErrorMessage(error: AuthError | null): string | null {
  if (!error) {
    return null;
  }
  if (isAuthRetryableFetchError(error)) {
    return "Couldn't reach Cubby. Check your connection and try again.";
  }
  return (error.code && authErrorMessages[error.code]) || error.message;
}

// A guest keeps the same user, and so all their goals, once their email is confirmed.
export async function sendAddEmailCode(email: string): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ email });
  return authErrorMessage(error);
}

export async function verifyAddEmailCode(email: string, token: string): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email_change' });
  return authErrorMessage(error);
}

export async function sendSignInCode(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  return authErrorMessage(error);
}

export async function verifySignInCode(email: string, token: string): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  return authErrorMessage(error);
}

// Only this device. Supabase's default would also sign out every other device.
export async function signOut(): Promise<string | null> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  return authErrorMessage(error);
}
