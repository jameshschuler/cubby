import { Skeleton } from '@/components/ui/skeleton';

export function PageLoading() {
  return (
    <div className="flex flex-col gap-4 p-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-8 w-full max-w-sm" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}
