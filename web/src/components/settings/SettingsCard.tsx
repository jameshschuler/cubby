import type { PropsWithChildren } from 'react';

import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SettingsCardProps {
  title: string;
  description: string;
}

export function SettingsCard({
  title,
  description,
  children,
}: PropsWithChildren<SettingsCardProps>) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>{children}</CardAction>
      </CardHeader>
    </Card>
  );
}
