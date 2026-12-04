import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import { AchievementToaster } from '@/components/achievements/AchievementToaster';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppTabBar } from '@/components/layout/AppTabBar';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { PageLoadError } from '@/components/layout/PageLoadError';
import { PageLoading } from '@/components/layout/PageLoading';
import { SavedCopyBanner } from '@/components/layout/SavedCopyBanner';
import { UpdatePrompt } from '@/components/layout/UpdatePrompt';
import { Toaster } from '@/components/ui/sonner';
import { useIsMobile } from '@/hooks/useIsMobile';
import { openAppData } from '@/lib/queries';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) => openAppData(context.queryClient),
  pendingComponent: PageLoading,
  errorComponent: PageLoadError,
  component: RootLayout,
});

function RootLayout() {
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-dvh">
      {!isMobile && <AppSidebar />}
      <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 p-4 pb-24 md:p-6">
        <OfflineBanner />
        <SavedCopyBanner />
        <Outlet />
      </main>
      {isMobile && <AppTabBar />}
      <Toaster position="top-center" />
      <AchievementToaster />
      <UpdatePrompt />
    </div>
  );
}
