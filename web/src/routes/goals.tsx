import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/goals')({
  component: GoalsPage,
});

function GoalsPage() {
  return <h1 className="text-lg font-medium">Goals</h1>;
}
