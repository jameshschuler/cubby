import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { type FormEvent, useState } from 'react';

import { SendAgainButton } from '@/components/login/SendAgainButton';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { emailCodeLength, isEmailAddress, isEmailCode } from '@/lib/account';
import { loginErrorMessage, type SentCode, sendLoginCode, verifyLoginCode } from '@/lib/supabase';

function getSubmitLabel(codeSent: boolean, isPending: boolean) {
  if (codeSent) {
    return isPending ? 'Logging in…' : 'Log in';
  }
  return isPending ? 'Sending…' : 'Send code';
}

interface LoginFormProps {
  onLoggedIn: (guestToken: string | null) => Promise<void>;
}

export function LoginForm({ onLoggedIn }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<SentCode | null>(null);
  const [sends, setSends] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setIsPending(true);
    setError(null);
    try {
      await task();
    } catch (taskError) {
      setError(loginErrorMessage(taskError));
    } finally {
      setIsPending(false);
    }
  };

  const send = (address: string) =>
    run(async () => {
      setSent(await sendLoginCode(address));
      setSends((count) => count + 1);
    });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!sent) {
      if (!isEmailAddress(email.trim())) {
        setError('Enter an email address.');
        return;
      }
      send(email.trim());
      return;
    }
    if (!isEmailCode(code)) {
      setError('Enter the code from the email.');
      return;
    }
    run(async () => onLoggedIn(await verifyLoginCode(sent, code)));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {sent ? (
        <Field data-invalid={error !== null}>
          <FieldLabel htmlFor="email-code">Code</FieldLabel>
          <InputOTP
            id="email-code"
            maxLength={emailCodeLength}
            pattern={REGEXP_ONLY_DIGITS}
            autoComplete="one-time-code"
            autoFocus
            value={code}
            readOnly={isPending}
            aria-invalid={error !== null}
            onChange={(value) => {
              setCode(value);
              setError(null);
            }}
          >
            <InputOTPGroup className="gap-2 has-aria-invalid:ring-0">
              {Array.from({ length: emailCodeLength }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  aria-invalid={error !== null}
                  className="size-10 rounded-md border text-base tabular-nums first:rounded-md last:rounded-md"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <FieldDescription>We sent a code to {sent.email}.</FieldDescription>
          <FieldError>{error}</FieldError>
        </Field>
      ) : (
        <Field data-invalid={error !== null}>
          <FieldLabel htmlFor="account-email">Email</FieldLabel>
          <Input
            id="account-email"
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            readOnly={isPending}
            aria-invalid={error !== null}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
          />
          <FieldError>{error}</FieldError>
        </Field>
      )}
      <Button type="submit" disabled={isPending}>
        {getSubmitLabel(sent !== null, isPending)}
      </Button>
      {sent && (
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => {
              setSent(null);
              setCode('');
              setError(null);
            }}
          >
            Use a different email
          </Button>
          <SendAgainButton key={sends} disabled={isPending} onClick={() => send(sent.email)} />
        </div>
      )}
    </form>
  );
}
