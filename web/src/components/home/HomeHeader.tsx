import { Link } from '@tanstack/react-router';
import { SlidersHorizontal } from 'lucide-react';

import { LoginLink } from '@/components/login/LoginLink';
import { LogoButton } from '@/components/layout/LogoButton';
import { buttonVariants } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/useIsMobile';

export function HomeHeader() {
  const isMobile = useIsMobile();

  if (!isMobile) {
    return <h1 className="text-lg font-medium">Home</h1>;
  }

  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <LogoButton />
        <h1 className="text-lg font-medium">Cubby</h1>
      </div>
      <div className="flex items-center gap-1">
        <LoginLink className={buttonVariants({ variant: 'outline', size: 'sm' })} />
        <Link
          to="/settings"
          aria-label="Settings"
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        >
          <SlidersHorizontal />
        </Link>
      </div>
    </header>
  );
}
