import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import type { PropsWithChildren } from 'react';

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { cn } from '@/lib/utils';

interface BottomDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fullHeight?: boolean;
}

export function BottomDrawer({
  open,
  onOpenChange,
  title,
  description,
  fullHeight = false,
  children,
}: PropsWithChildren<BottomDrawerProps>) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerPrimitive.VirtualKeyboardProvider>
        <DrawerContent
          className={cn(
            'data-[swipe-direction=down]:bottom-(--drawer-keyboard-inset,0px)',
            fullHeight
              ? 'h-[calc(100dvh-var(--drawer-keyboard-inset,0px))] max-h-none pt-[env(safe-area-inset-top)] data-[swipe-direction=down]:rounded-t-none'
              : 'data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem-var(--drawer-keyboard-inset,0px))]'
          )}
        >
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </DrawerHeader>
          <div className="overflow-y-auto p-4 pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--drawer-keyboard-inset,0px)))]">
            {children}
          </div>
        </DrawerContent>
      </DrawerPrimitive.VirtualKeyboardProvider>
    </Drawer>
  );
}
