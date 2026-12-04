import {
  createClient,
  isAuthError,
  isAuthRetryableFetchError,
  type Session,
} from '@supabase/supabase-js';

import { isEmailTaken } from '@/lib/account';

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

export type LoginPath = 'new-email' | 'existing-account';

export interface SentCode {
  email: string;
  path: LoginPath;
}

const authErrorMessages: Record<string, string> = {
  otp_expired: 'That code is wrong or has expired. Check it, or send a new one.',
  over_email_send_rate_limit: 'Too many tries. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
};

export function loginErrorMessage(error: unknown): string {
  if (!isAuthError(error)) {
    return 'Something went wrong. Try again.';
  }
  if (isAuthRetryableFetchError(error) && error.status === 0) {
    return "Couldn't reach Cubby. Check your connection and try again.";
  }
  return (error.code && authErrorMessages[error.code]) || error.message;
}

// A new email is added to the guest, so it keeps its user and all its goals. An email that already
// has an account gets a code to log into that account instead.
export async function sendLoginCode(email: string): Promise<SentCode> {
  await ensureSession();
  const { error } = await supabase.auth.updateUser({ email });
  if (!error) {
    return { email, path: 'new-email' };
  }
  if (!isEmailTaken(error)) {
    throw error;
  }
  const { error: otpError } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  if (otpError) {
    throw otpError;
  }
  return { email, path: 'existing-account' };
}

// Returns the guest's token when its data needs moving into the account. It's read before the
// code is checked, because checking it replaces the guest's session.
export async function verifyLoginCode(sent: SentCode, code: string): Promise<string | null> {
  const guest = sent.path === 'existing-account' ? await ensureSession() : null;
  const { error } = await supabase.auth.verifyOtp({
    email: sent.email,
    token: code,
    type: sent.path === 'new-email' ? 'email_change' : 'email',
  });
  if (error) {
    throw error;
  }
  return guest?.access_token ?? null;
}

// Only this device. Supabase's default would also log out every other device.
export async function logOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) {
    throw error;
  }
}
