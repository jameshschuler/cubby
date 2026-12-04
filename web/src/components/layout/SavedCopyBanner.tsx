import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';

import { StatusBanner } from '@/components/layout/StatusBanner';
import { Button } from '@/components/ui/button';
import { useIsOnline } from '@/hooks/useIsOnline';
import { appDataQuery, isSavedCopy } from '@/lib/queries';

export function SavedCopyBanner() {
  const isOnline = useIsOnline();
  const query = useQuery(appDataQuery);

  if (!isOnline || !isSavedCopy(query)) {
    return null;
  }

  if (query.isError && !query.isFetching) {
    return (
      <StatusBanner>
        <p className="min-w-0 flex-1">
          Cubby couldn't load your latest goals. You can look around, but changes are paused.
        </p>
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>
          Try again
        </Button>
      </StatusBanner>
    );
  }

  return (
    <StatusBanner>
      <RefreshCw aria-hidden className="size-4 shrink-0 animate-spin" />
      <p className="min-w-0 flex-1">
        Getting your latest goals. Changes are paused until they load.
      </p>
    </StatusBanner>
  );
}
