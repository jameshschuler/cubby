export function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Supabase sends 6-digit codes by default, and up to 10 digits if configured.
export function isEmailCode(value: string): boolean {
  return /^\d{6,10}$/.test(value);
}
