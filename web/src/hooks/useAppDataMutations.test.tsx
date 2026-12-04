import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';

import { useAddGoal } from '@/hooks/useAppDataMutations';
import { appDataQuery, openAppData } from '@/lib/queries';
import { offlineCopy } from '@/lib/offline-copy';
import { repository } from '@/lib/repository';

function GoalList() {
  const { data } = useSuspenseQuery(appDataQuery);
  const addGoal = useAddGoal();

  return (
    <>
      <ul>
        {data.goals.map((goal) => (
          <li key={goal.id}>{goal.name}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() =>
          addGoal.mutate({
            name: 'Emergency fund',
            institution: '',
            targetAmount: 2500,
            isRecurring: false,
            period: 'month',
          })
        }
      >
        Add goal
      </button>
      {addGoal.isError && <p>Couldn't save</p>}
    </>
  );
}

function renderGoalList(queryClient = new QueryClient()) {
  render(
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<p>Loading</p>}>
        <GoalList />
      </Suspense>
    </QueryClientProvider>
  );
}

describe('useAppDataMutations', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it('shows the saved change', async () => {
    renderGoalList();

    await userEvent.click(await screen.findByRole('button', { name: 'Add goal' }));

    expect(await screen.findByRole('listitem')).toHaveTextContent('Emergency fund');
  });

  it('fails a change straight away while offline', async () => {
    renderGoalList();
    const addGoal = await screen.findByRole('button', { name: 'Add goal' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    onlineManager.setOnline(false);

    await userEvent.click(addGoal);

    expect(await screen.findByText("Couldn't save")).toBeInTheDocument();
  });

  it('fails a change while showing the saved copy', async () => {
    await offlineCopy.save(await repository.load());
    const queryClient = new QueryClient();
    await openAppData(queryClient);
    const save = vi.spyOn(repository, 'addGoal');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {}))
    );
    renderGoalList(queryClient);

    await userEvent.click(await screen.findByRole('button', { name: 'Add goal' }));

    expect(await screen.findByText("Couldn't save")).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });
});
