import { type ReactNode, useState } from 'react';

import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { SettingsCard } from '@/components/settings/SettingsCard';
import { Button } from '@/components/ui/button';

interface EditableSettingCardProps {
  title: string;
  summary: string;
  dialogDescription: string;
  children: (close: () => void) => ReactNode;
}

export function EditableSettingCard({
  title,
  summary,
  dialogDescription,
  children,
}: EditableSettingCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <SettingsCard title={title} description={summary}>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Edit ${title.toLowerCase()}`}
        onClick={() => setOpen(true)}
      >
        Edit
      </Button>
      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={dialogDescription}
      >
        {children(() => setOpen(false))}
      </ResponsiveDialog>
    </SettingsCard>
  );
}
