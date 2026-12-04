import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { offlineCopy } from '@/lib/offline-copy';

// After logging in or out, the app belongs to someone else, so reload everything for the new
// user before moving on.
export function useStartFresh() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async (to: '/' | '/login') => {
    await queryClient.cancelQueries();
    await offlineCopy.clear();
    await queryClient.resetQueries();
    await navigate({ to });
  };
}
