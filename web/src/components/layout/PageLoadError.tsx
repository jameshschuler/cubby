import { useRouter } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';

export function PageLoadError() {
  const router = useRouter();

  return (
    <div role="alert" className="mx-auto flex max-w-sm flex-col items-start gap-3 p-4 pt-16">
      <h1 className="text-base font-medium">Cubby couldn't load your data</h1>
      <p className="text-sm text-muted-foreground">
        Your saved goals are still in this browser. Changes are paused until they load.
      </p>
      <Button onClick={() => router.invalidate()}>Try again</Button>
    </div>
  );
}
