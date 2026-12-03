import { useSuspenseQuery } from '@tanstack/react-query';

import { LoggedInAccountCard } from '@/components/settings/LoggedInAccountCard';
import { accountQuery } from '@/lib/queries';

export function AccountSetting() {
  const { email, isGuest } = useSuspenseQuery(accountQuery).data;

  if (isGuest || !email) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">Account</h2>
      <LoggedInAccountCard email={email} />
    </section>
  );
}
