import { createFileRoute } from '@tanstack/react-router';

import { GoalsScreen } from '@/components/goals/GoalsScreen';

export const Route = createFileRoute('/goals/')({
  component: GoalsScreen,
});
