import { queryOptions } from '@tanstack/react-query';

import { repository } from '@/lib/repository';
import { getAccount } from '@/lib/supabase';

export const appDataQuery = queryOptions({
  queryKey: ['app-data'],
  queryFn: () => repository.load(),
  // Load runs offline too: the repository falls back to the offline copy.
  networkMode: 'offlineFirst',
});

export const accountQuery = queryOptions({
  queryKey: ['account'],
  queryFn: getAccount,
  networkMode: 'offlineFirst',
});
