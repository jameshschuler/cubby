import { isAuthError } from '@supabase/supabase-js';

export const resendCodeDelayMs = 60_000;

export function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Matches the email OTP length set in Supabase Auth, which defaults to 6.
export const emailCodeLength = 6;

export function isEmailCode(value: string): boolean {
  return value.length === emailCodeLength && /^\d+$/.test(value);
}

export function isEmailTaken(error: unknown): boolean {
  return (
    isAuthError(error) && (error.code === 'email_exists' || error.code === 'user_already_exists')
  );
}
