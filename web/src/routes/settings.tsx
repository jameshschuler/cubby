import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';

import { AccountSetting } from '@/components/settings/AccountSetting';
import { EraseDataSetting } from '@/components/settings/EraseDataSetting';
import { ExportDataSetting } from '@/components/settings/ExportDataSetting';
import { EditableSettingCard } from '@/components/settings/EditableSettingCard';
import { IncomeForm } from '@/components/settings/IncomeForm';
import { SavingsTargetForm } from '@/components/settings/SavingsTargetForm';
import { buttonVariants } from '@/components/ui/button';
import { accountQuery, appDataQuery } from '@/lib/queries';
import { getSavingsTargetSummary } from '@/lib/savings';
import { getIncomeSummary } from '@/lib/settings';

export const Route = createFileRoute('/settings')({
  loader: ({ context }) => context.queryClient.query({ ...accountQuery, staleTime: 'static' }),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings } = useSuspenseQuery(appDataQuery).data;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <header className="flex items-center gap-2">
        <Link
          to="/"
          aria-label="Back to home"
          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        >
          <ChevronLeft />
        </Link>
        <h1 className="text-lg font-medium">Settings</h1>
      </header>
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Account</h2>
        <AccountSetting />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Savings</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <EditableSettingCard
            title="Income"
            summary={getIncomeSummary(settings)}
            dialogDescription="Used to work out your savings rate."
          >
            {(close) => <IncomeForm onDone={close} />}
          </EditableSettingCard>
          <EditableSettingCard
            title="Savings target"
            summary={getSavingsTargetSummary(settings)}
            dialogDescription="Pick a share of your income or a yearly amount to aim for."
          >
            {(close) => <SavingsTargetForm onDone={close} />}
          </EditableSettingCard>
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">Your data</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <ExportDataSetting />
          <EraseDataSetting />
        </div>
      </section>
    </div>
  );
}
