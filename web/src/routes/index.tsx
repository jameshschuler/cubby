import { createFileRoute } from '@tanstack/react-router';

import { HomeScreen } from '@/components/home/HomeScreen';
import { HomeProvider } from '@/contexts/home-context';

export const Route = createFileRoute('/')({
  component: HomePage,
});

function HomePage() {
  return (
    <HomeProvider>
      <HomeScreen />
    </HomeProvider>
  );
}
