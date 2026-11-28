import { Award, ChartColumn, House, Target } from 'lucide-react';

export const mainNavItems = [
  { to: '/', label: 'Home', icon: House },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/stats', label: 'Stats', icon: ChartColumn },
] as const;
