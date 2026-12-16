import type { ComponentProps } from 'react';

import { BottomDrawer } from '@/components/layout/BottomDrawer';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/useIsMobile';

export function ResponsiveDialog({
  open,
  onOpenChange,
  title,
  description,
  fullHeight,
  children,
}: ComponentProps<typeof BottomDrawer>) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <BottomDrawer
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        description={description}
        fullHeight={fullHeight}
      >
        {children}
      </BottomDrawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
