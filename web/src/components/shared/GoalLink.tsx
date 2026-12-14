import { Link } from '@tanstack/react-router';

import type { Goal } from '@/types/app-data';

// Covers the whole card. The card's buttons are positioned so they stay clickable above it.
export function GoalLink({ goal }: { goal: Goal }) {
  return (
    <Link
      to="/goals/$goalId"
      params={{ goalId: goal.id }}
      className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-1 focus-visible:after:ring-ring"
    >
      {goal.name}
    </Link>
  );
}
