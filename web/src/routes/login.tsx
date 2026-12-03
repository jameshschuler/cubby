import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { GuestDataNotMoved } from '@/components/login/GuestDataNotMoved';
import { LoginForm } from '@/components/login/LoginForm';
import { Card, CardContent } from '@/components/ui/card';
import { useStartFresh } from '@/hooks/useStartFresh';
import { accountQuery } from '@/lib/queries';
import { repository } from '@/lib/repository';
import { getAccount } from '@/lib/supabase';

export const Route = createFileRoute('/login')({
  loader: async ({ context }) => {
    const account = await context.queryClient.query({ ...accountQuery, staleTime: 'static' });
    if (!account.isGuest) {
      throw redirect({ to: '/settings' });
    }
  },
  component: LoginPage,
});

interface NotMoved {
  guestToken: string;
  reason: string;
}

function LoginPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const startFresh = useStartFresh();
  const [notMoved, setNotMoved] = useState<NotMoved | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const moveGuestData = async (guestToken: string) => {
    setIsMoving(true);
    try {
      await repository.moveGuestData(guestToken);
    } catch (error) {
      setNotMoved({
        guestToken,
        reason: error instanceof Error ? error.message : 'Something went wrong.',
      });
      setIsMoving(false);
      return;
    }
    await startFresh('/');
  };

  const handleLoggedIn = async (guestToken: string | null) => {
    if (guestToken) {
      await moveGuestData(guestToken);
      return;
    }
    queryClient.setQueryData(accountQuery.queryKey, await getAccount());
    await navigate({ to: '/' });
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <h1 className="text-lg font-medium">Log in</h1>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="text-muted-foreground">We'll email you a code. Your goals come with you.</p>
          {notMoved ? (
            <GuestDataNotMoved
              reason={notMoved.reason}
              isPending={isMoving}
              onRetry={() => moveGuestData(notMoved.guestToken)}
              onSkip={() => startFresh('/')}
            />
          ) : (
            <LoginForm onLoggedIn={handleLoggedIn} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
