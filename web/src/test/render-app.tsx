import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router';
import { render } from '@testing-library/react';

import { createAppRouter } from '@/router';

export function renderApp(path = '/') {
  const router = createAppRouter(
    createMemoryHistory({ initialEntries: [path] }),
    new QueryClient({ defaultOptions: { queries: { retry: false } } })
  );
  return { router, ...render(<RouterProvider router={router} />) };
}
