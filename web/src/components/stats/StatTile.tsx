import type { PropsWithChildren } from 'react';

import { Card, CardContent } from '@/components/ui/card';

interface StatTileProps {
  label: string;
  value: string;
}

export function StatTile({ label, value, children }: PropsWithChildren<StatTileProps>) {
  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-xl font-medium tabular-nums">{value}</p>
        {children}
      </CardContent>
    </Card>
  );
}
