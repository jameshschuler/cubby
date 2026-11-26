import { useSuspenseQuery } from '@tanstack/react-query';

import { SettingsCard } from '@/components/settings/SettingsCard';
import { Button } from '@/components/ui/button';
import { downloadJson } from '@/lib/download';
import { appDataQuery } from '@/lib/queries';
import { getExportFileName } from '@/lib/settings';

export function ExportDataSetting() {
  const { data } = useSuspenseQuery(appDataQuery);

  return (
    <SettingsCard
      title="Export data"
      description="Download your goals, progress and settings as a JSON file."
    >
      <Button
        variant="outline"
        size="sm"
        onClick={() => downloadJson(getExportFileName(new Date()), data)}
      >
        Export JSON
      </Button>
    </SettingsCard>
  );
}
