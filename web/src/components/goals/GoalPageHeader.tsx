import { Link } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';
import type { PropsWithChildren } from 'react';

import { buttonVariants } from '@/components/ui/button';

export function GoalPageHeader({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <header className="flex items-center gap-2">
      <Link
        to="/goals"
        aria-label="Back to goals"
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <ChevronLeft />
      </Link>
      <h1 className="min-w-0 flex-1 truncate text-lg font-medium">{title}</h1>
      {children}
    </header>
  );
}
