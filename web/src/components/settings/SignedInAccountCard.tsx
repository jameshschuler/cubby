import { useState } from 'react';
import { toast } from 'sonner';

import { SettingsCard } from '@/components/settings/SettingsCard';
import { Button } from '@/components/ui/button';
import { useStartFresh } from '@/hooks/useStartFresh';
import { signOut } from '@/lib/supabase';

export function SignedInAccountCard({ email }: { email: string }) {
  const startFresh = useStartFresh();
  const [isPending, setIsPending] = useState(false);

  const handleSignOut = async () => {
    setIsPending(true);
    const error = await signOut();
    setIsPending(false);
    if (error) {
      toast.error(error);
      return;
    }
    await startFresh();
  };

  return (
    <SettingsCard title="Account" description={`Signed in as ${email}`}>
      <Button variant="outline" size="sm" disabled={isPending} onClick={handleSignOut}>
        {isPending ? 'Signing out…' : 'Sign out'}
      </Button>
    </SettingsCard>
  );
}
