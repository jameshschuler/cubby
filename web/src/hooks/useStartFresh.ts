import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { offlineCopy } from '@/lib/offline-copy';

// After signing in or out, the app belongs to someone else, so reload everything for the new
// user and go back to Home.
export function useStartFresh() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async () => {
    await offlineCopy.clear();
    await queryClient.resetQueries();
    await navigate({ to: '/' });
  };
}
