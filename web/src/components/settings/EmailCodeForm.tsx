import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { isEmailCode, isEmailAddress } from '@/lib/account';

function getSubmitLabel(codeSent: boolean, isPending: boolean, verifyLabel: string) {
  if (codeSent) {
    return isPending ? 'Checking…' : verifyLabel;
  }
  return isPending ? 'Sending…' : 'Send code';
}

interface EmailCodeFormProps {
  sendCode: (email: string) => Promise<string | null>;
  verifyCode: (email: string, code: string) => Promise<string | null>;
  verifyLabel: string;
  onVerified: () => void | Promise<void>;
}

export function EmailCodeForm({
  sendCode,
  verifyCode,
  verifyLabel,
  onVerified,
}: EmailCodeFormProps) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const run = async (task: () => Promise<string | null>, onSuccess: () => void | Promise<void>) => {
    setIsPending(true);
    try {
      const message = await task();
      if (message) {
        setError(message);
        return;
      }
      await onSuccess();
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setIsPending(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!codeSent) {
      if (!isEmailAddress(trimmedEmail)) {
        setError('Enter an email address.');
        return;
      }
      run(
        () => sendCode(trimmedEmail),
        () => setCodeSent(true)
      );
      return;
    }
    if (!isEmailCode(code.trim())) {
      setError('Enter the code from the email.');
      return;
    }
    run(() => verifyCode(trimmedEmail, code.trim()), onVerified);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {codeSent ? (
        <Field data-invalid={error !== null}>
          <FieldLabel htmlFor="email-code">Code</FieldLabel>
          <Input
            id="email-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            readOnly={isPending}
            aria-invalid={error !== null}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
          />
          <FieldDescription>We sent a code to {email.trim()}.</FieldDescription>
          <FieldError>{error}</FieldError>
        </Field>
      ) : (
        <Field data-invalid={error !== null}>
          <FieldLabel htmlFor="account-email">Email</FieldLabel>
          <Input
            id="account-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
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
      <div className="flex justify-end gap-2">
        {codeSent && (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => {
              setCodeSent(false);
              setCode('');
              setError(null);
            }}
          >
            Use a different email
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {getSubmitLabel(codeSent, isPending, verifyLabel)}
        </Button>
      </div>
    </form>
  );
}
