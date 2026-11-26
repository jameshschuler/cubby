import { Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';

export function GoalsHeader() {
  return (
    <header className="flex items-center justify-between gap-3">
      <h1 className="text-lg font-medium">Goals</h1>
      <Link to="/goals/new" className={buttonVariants()}>
        <Plus data-icon="inline-start" />
        Add goal
      </Link>
    </header>
  );
}
