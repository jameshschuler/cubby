import { WifiOff } from 'lucide-react';

import { useIsOnline } from '@/hooks/useIsOnline';

export function OfflineBanner() {
  const isOnline = useIsOnline();

  if (isOnline) {
    return null;
  }

  return (
    <p
      role="status"
      className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
    >
      <WifiOff aria-hidden className="size-4 shrink-0" />
      You're offline. You can look around, but changes are paused until you reconnect.
    </p>
  );
}
