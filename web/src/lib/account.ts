import { isAuthError } from '@supabase/supabase-js';

export const resendCodeDelayMs = 60_000;

export function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Supabase sends 6-digit codes by default, and up to 10 digits if configured.
export function isEmailCode(value: string): boolean {
  return /^\d{6,10}$/.test(value);
}

export function isEmailTaken(error: unknown): boolean {
  return (
    isAuthError(error) && (error.code === 'email_exists' || error.code === 'user_already_exists')
  );
}
