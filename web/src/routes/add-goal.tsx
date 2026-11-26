import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/add-goal')({
  component: AddGoalPage,
});

function AddGoalPage() {
  return <h1 className="text-lg font-medium">New goal</h1>;
}
