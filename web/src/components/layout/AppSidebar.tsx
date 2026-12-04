import { Link } from '@tanstack/react-router';
import { SlidersHorizontal } from 'lucide-react';

import { LoginLink } from '@/components/login/LoginLink';
import { LogoButton } from '@/components/layout/LogoButton';
import { mainNavItems } from '@/components/layout/nav-items';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const linkClassName = cn(
  buttonVariants({ variant: 'ghost' }),
  'justify-start text-sidebar-foreground/80 data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground'
);

export function AppSidebar() {
  return (
    <aside className="sticky top-0 flex h-dvh w-56 shrink-0 flex-col gap-4 border-r border-sidebar-border bg-sidebar p-3">
      <div className="flex items-center gap-1">
        <LogoButton />
        <span className="font-medium">Cubby</span>
      </div>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
        {mainNavItems.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === '/' }} className={linkClassName}>
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        ))}
        <div className="mt-auto flex flex-col gap-1">
          <LoginLink className={linkClassName} />
          <Link to="/settings" className={linkClassName}>
            <SlidersHorizontal className="size-4" aria-hidden />
            Settings
          </Link>
        </div>
      </nav>
    </aside>
  );
}
