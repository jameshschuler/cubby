import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { shouldRetry } from '@/lib/http-errors';
import { routeTree } from '@/routeTree.gen';

export function createAppRouter(
  history?: RouterHistory,
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } })
) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
