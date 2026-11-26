import { Link } from '@tanstack/react-router';
import { Award, ChartColumn, House, Target } from 'lucide-react';

const tabs = [
  { to: '/', label: 'Home', icon: House },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/stats', label: 'Stats', icon: ChartColumn },
] as const;

export function AppTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex max-w-5xl">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === '/' }}
            className="flex min-w-0 flex-1 flex-col items-center gap-1 py-2 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[status=active]:font-medium data-[status=active]:text-primary"
          >
            <Icon className="size-5" aria-hidden />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
