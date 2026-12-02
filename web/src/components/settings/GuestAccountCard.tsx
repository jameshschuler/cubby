import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { EmailCodeForm } from '@/components/settings/EmailCodeForm';
import { SettingsCard } from '@/components/settings/SettingsCard';
import { Button } from '@/components/ui/button';
import { useStartFresh } from '@/hooks/useStartFresh';
import { accountQuery } from '@/lib/queries';
import {
  getAccount,
  sendAddEmailCode,
  sendSignInCode,
  verifyAddEmailCode,
  verifySignInCode,
} from '@/lib/supabase';

type OpenDialog = 'add-email' | 'sign-in' | null;

export function GuestAccountCard() {
  const queryClient = useQueryClient();
  const startFresh = useStartFresh();
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

  const handleEmailAdded = async () => {
    queryClient.setQueryData(accountQuery.queryKey, await getAccount());
    setOpenDialog(null);
  };

  return (
    <SettingsCard
      title="Account"
      description="You're using Cubby as a guest. Add your email to keep your goals if you lose this device, and to use them on others."
    >
      <div className="flex gap-2">
        <Button variant="ghost" size="sm" onClick={() => setOpenDialog('sign-in')}>
          Sign in
        </Button>
        <Button variant="outline" size="sm" onClick={() => setOpenDialog('add-email')}>
          Add email
        </Button>
      </div>
      <ResponsiveDialog
        open={openDialog === 'add-email'}
        onOpenChange={(open) => setOpenDialog(open ? 'add-email' : null)}
        title="Add your email"
        description="We'll email you a code. Your goals stay as they are."
      >
        <EmailCodeForm
          sendCode={sendAddEmailCode}
          verifyCode={verifyAddEmailCode}
          verifyLabel="Add email"
          onVerified={handleEmailAdded}
        />
      </ResponsiveDialog>
      <ResponsiveDialog
        open={openDialog === 'sign-in'}
        onOpenChange={(open) => setOpenDialog(open ? 'sign-in' : null)}
        title="Sign in"
        description="We'll email you a code. Goals you made here as a guest won't move to your account."
      >
        <EmailCodeForm
          sendCode={sendSignInCode}
          verifyCode={verifySignInCode}
          verifyLabel="Sign in"
          onVerified={() => {
            setOpenDialog(null);
            return startFresh();
          }}
        />
      </ResponsiveDialog>
    </SettingsCard>
  );
}
