import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

import { achievements } from '@/components/achievements/achievement-constants';
import {
  type AchievementStatusMap,
  getAchievementStatuses,
  getNewlyUnlocked,
} from '@/lib/achievements';
import { appDataQuery } from '@/lib/queries';

export function AchievementToaster() {
  const { data } = useSuspenseQuery(appDataQuery);
  const navigate = useNavigate();
  const previousStatuses = useRef<AchievementStatusMap | null>(null);

  useEffect(() => {
    const statuses = getAchievementStatuses(data);
    const previous = previousStatuses.current;
    previousStatuses.current = statuses;
    if (!previous) {
      return;
    }

    const unlocked = getNewlyUnlocked(previous, statuses);

    for (const id of unlocked) {
      const achievement = achievements.find((item) => item.id === id);
      toast('Achievement unlocked', {
        description: achievement?.title,
        action: { label: 'View', onClick: () => navigate({ to: '/achievements' }) },
      });
    }
  }, [data, navigate]);

  return null;
}
