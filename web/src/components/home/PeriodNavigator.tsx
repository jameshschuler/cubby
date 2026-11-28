import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useHomeContext } from '@/contexts/home-context';

export function PeriodNavigator() {
  const { periodLabel, movePeriod } = useHomeContext();

  if (!periodLabel) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Previous period"
        onClick={() => movePeriod(-1)}
      >
        <ChevronLeft />
      </Button>
      <h2 className="min-w-0 truncate text-sm font-medium" aria-live="polite">
        {periodLabel}
      </h2>
      <Button variant="ghost" size="icon" aria-label="Next period" onClick={() => movePeriod(1)}>
        <ChevronRight />
      </Button>
    </div>
  );
}
