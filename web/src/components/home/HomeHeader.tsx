import { Link } from '@tanstack/react-router';
import { SlidersHorizontal } from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import { useHomeContext } from '@/contexts/home-context';

export function HomeHeader() {
  const { registerLogoTap } = useHomeContext();

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Cubby logo" onClick={registerLogoTap}>
          <img src="/icon.png" alt="" className="size-7 rounded-md" />
        </Button>
        <h1 className="text-lg font-medium">Cubby</h1>
      </div>
      <Link
        to="/settings"
        aria-label="Settings"
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <SlidersHorizontal />
      </Link>
    </header>
  );
}
