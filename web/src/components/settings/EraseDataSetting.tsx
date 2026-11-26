import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { SettingsCard } from '@/components/settings/SettingsCard';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { useResetAppData } from '@/hooks/useAppDataMutations';

export function EraseDataSetting() {
  const navigate = useNavigate();
  const resetAppData = useResetAppData();
  const [open, setOpen] = useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (resetAppData.isPending) {
      return;
    }

    setOpen(nextOpen);
    if (!nextOpen) {
      resetAppData.reset();
    }
  };

  return (
    <SettingsCard
      title="Erase all data"
      description="Delete every goal, contribution and setting in this browser."
    >
      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
          Erase
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Erase all data?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes every goal, contribution and setting in this browser. Export
              your data first if you want a copy.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {resetAppData.isError && <FieldError>Couldn't erase your data. Try again.</FieldError>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetAppData.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={resetAppData.isPending}
              onClick={() =>
                resetAppData.mutate(undefined, { onSuccess: () => navigate({ to: '/' }) })
              }
            >
              Erase all data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsCard>
  );
}
