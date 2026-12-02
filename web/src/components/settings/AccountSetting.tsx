import { useSuspenseQuery } from '@tanstack/react-query';

import { GuestAccountCard } from '@/components/settings/GuestAccountCard';
import { SignedInAccountCard } from '@/components/settings/SignedInAccountCard';
import { accountQuery } from '@/lib/queries';

export function AccountSetting() {
  const { email, isGuest } = useSuspenseQuery(accountQuery).data;

  if (isGuest || !email) {
    return <GuestAccountCard />;
  }

  return <SignedInAccountCard email={email} />;
}
