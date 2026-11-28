import { Link } from '@tanstack/react-router';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface FirstRunOnboardingCardProps {
  title?: string;
  body?: string;
  buttonLabel?: string;
}

export function FirstRunOnboardingCard({
  title = 'Welcome to Cubby',
  body = 'Start with one goal to track your progress, see your momentum, and build a simple plan.',
  buttonLabel = 'Create first goal',
}: FirstRunOnboardingCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{body}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link to="/goals/new" className={buttonVariants()}>
          {buttonLabel}
        </Link>
      </CardContent>
    </Card>
  );
}
