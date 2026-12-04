import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import type { PropsWithChildren } from 'react';

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';

interface BottomDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
}

export function BottomDrawer({
  open,
  onOpenChange,
  title,
  description,
  children,
}: PropsWithChildren<BottomDrawerProps>) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerPrimitive.VirtualKeyboardProvider>
        <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem-var(--drawer-keyboard-inset,0px))] data-[swipe-direction=down]:bottom-(--drawer-keyboard-inset,0px)">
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
