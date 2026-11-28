import { queryOptions } from '@tanstack/react-query';

import { repository } from '@/lib/repository';

export const appDataQuery = queryOptions({
  queryKey: ['app-data'],
  queryFn: () => repository.load(),
});
