import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import { AchievementToaster } from '@/components/achievements/AchievementToaster';
import { AppTabBar } from '@/components/layout/AppTabBar';
import { PageLoadError } from '@/components/layout/PageLoadError';
import { PageLoading } from '@/components/layout/PageLoading';
import { UpdatePrompt } from '@/components/layout/UpdatePrompt';
import { Toaster } from '@/components/ui/sonner';
import { appDataQuery } from '@/lib/queries';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => context.queryClient.query({ ...appDataQuery, staleTime: 'static' }),
  pendingComponent: PageLoading,
  errorComponent: PageLoadError,
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col">
      <main className="min-w-0 flex-1 p-4 pb-24">
        <Outlet />
      </main>
      <AppTabBar />
      <Toaster position="top-center" />
      <AchievementToaster />
      <UpdatePrompt />
    </div>
  );
}
