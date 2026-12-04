import { WifiOff } from 'lucide-react';

import { StatusBanner } from '@/components/layout/StatusBanner';
import { useIsOnline } from '@/hooks/useIsOnline';

export function OfflineBanner() {
  const isOnline = useIsOnline();

  if (isOnline) {
    return null;
  }

  return (
    <StatusBanner>
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        You're offline. You can look around, but changes are paused until you reconnect.
      </p>
    </StatusBanner>
  );
}
