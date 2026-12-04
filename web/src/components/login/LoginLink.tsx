import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { LogIn } from 'lucide-react';

import { accountQuery } from '@/lib/queries';

export function LoginLink({ className }: { className: string }) {
  const { data: account } = useQuery(accountQuery);

  if (!account?.isGuest) {
    return null;
  }

  return (
    <Link to="/login" className={className}>
      <LogIn className="size-4" aria-hidden />
      Log in
    </Link>
  );
}
