import { Link } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';
import type { PropsWithChildren } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function GoalFormPage({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <header className="flex items-center gap-2">
        <Link
          to="/goals"
          aria-label="Back to goals"
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        >
          <ChevronLeft />
        </Link>
        <h1 className="text-lg font-medium">{title}</h1>
      </header>
      <Card>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
