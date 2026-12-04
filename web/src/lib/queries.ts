import { queryOptions, type QueryClient } from '@tanstack/react-query';

import { repository } from '@/lib/repository';
import { getAccount } from '@/lib/supabase';

export const appDataQuery = queryOptions({
  queryKey: ['app-data'],
  queryFn: ({ signal }) => repository.load(signal),
  // Load runs offline too: the repository falls back to the offline copy.
  networkMode: 'offlineFirst',
});

export const accountQuery = queryOptions({
  queryKey: ['account'],
  queryFn: getAccount,
  networkMode: 'offlineFirst',
});

const savedCopyUpdatedAt = 0;

export const isSavedCopy = (state?: { data?: unknown; dataUpdatedAt: number }) =>
  state?.data !== undefined && state.dataUpdatedAt === savedCopyUpdatedAt;

// The API can take most of a minute to wake up, so the app opens on the copy this device saved,
// read-only. It's stale, so the screens reload it from the API as soon as they mount.
export async function openAppData(queryClient: QueryClient) {
  if (!queryClient.getQueryData(appDataQuery.queryKey)) {
    const copy = await repository.savedCopy();
    if (copy) {
      queryClient.setQueryData(appDataQuery.queryKey, copy, { updatedAt: savedCopyUpdatedAt });
    }
  }
  return queryClient.query({ ...appDataQuery, staleTime: 'static' });
}
