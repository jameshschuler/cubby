import { QueryClient, QueryClientProvider, useSuspenseQuery } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';

import { useAddGoal } from '@/hooks/useAppDataMutations';
import { appDataQuery } from '@/lib/queries';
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
            nickname: '',
            origin: '',
            targetAmount: 2500,
            isRecurring: false,
            recurringState: 'month',
          })
        }
      >
        Add goal
      </button>
    </>
  );
}

describe('useAppDataMutations', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('shows the saved change without reloading', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Suspense fallback={<p>Loading</p>}>
          <GoalList />
        </Suspense>
      </QueryClientProvider>
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Add goal' }));

    expect(await screen.findByRole('listitem')).toHaveTextContent('Emergency fund');
  });
});
