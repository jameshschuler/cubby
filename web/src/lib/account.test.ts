import { AuthApiError } from '@supabase/supabase-js';

import { isEmailAddress, isEmailCode, isEmailTaken } from '@/lib/account';

describe('isEmailAddress', () => {
  it.each([
    ['sam@example.com', true],
    ['sam.lee+cubby@mail.co.uk', true],
    ['', false],
    ['sam', false],
    ['sam@example', false],
    ['sam @example.com', false],
  ])('%s is %s', (value, want) => {
    expect(isEmailAddress(value)).toBe(want);
  });
});

describe('isEmailCode', () => {
  it.each([
    ['123456', true],
    ['1234567890', true],
    ['12345', false],
    ['12345678901', false],
    ['12 345', false],
    ['abcdef', false],
  ])('%s is %s', (value, want) => {
    expect(isEmailCode(value)).toBe(want);
  });
});

describe('isEmailTaken', () => {
  it.each([
    [new AuthApiError('taken', 422, 'email_exists'), true],
    [new AuthApiError('taken', 422, 'user_already_exists'), true],
    [new AuthApiError('invalid', 400, 'email_address_invalid'), false],
    [new Error('email_exists'), false],
    [null, false],
  ])('reads %o as taken: %s', (error, taken) => {
    expect(isEmailTaken(error)).toBe(taken);
  });
});
