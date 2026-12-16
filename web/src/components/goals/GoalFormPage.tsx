import type { PropsWithChildren } from 'react';

import { GoalPageHeader } from '@/components/goals/GoalPageHeader';
import { Card, CardContent } from '@/components/ui/card';

export function GoalFormPage({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <GoalPageHeader title={title} />
      <Card>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
