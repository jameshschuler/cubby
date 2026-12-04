import { useState } from 'react';
import { toast } from 'sonner';

import { SettingsCard } from '@/components/settings/SettingsCard';
import { Button } from '@/components/ui/button';
import { useStartFresh } from '@/hooks/useStartFresh';
import { loginErrorMessage, logOut } from '@/lib/supabase';

export function LoggedInAccountCard({ email }: { email: string }) {
  const startFresh = useStartFresh();
  const [isPending, setIsPending] = useState(false);

  const handleLogOut = async () => {
    setIsPending(true);
    try {
      await logOut();
    } catch (error) {
      toast.error(loginErrorMessage(error));
      setIsPending(false);
      return;
    }
    await startFresh('/login');
  };

  return (
    <SettingsCard title="Account" description={`Logged in as ${email}`}>
      <Button variant="outline" size="sm" disabled={isPending} onClick={handleLogOut}>
        {isPending ? 'Logging out…' : 'Log out'}
      </Button>
    </SettingsCard>
  );
}
