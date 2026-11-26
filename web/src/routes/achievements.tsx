import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/achievements')({
  component: AchievementsPage,
});

function AchievementsPage() {
  return <h1 className="text-lg font-medium">Achievements</h1>;
}
