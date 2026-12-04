import { QueryClient } from '@tanstack/react-query';

import { offlineCopy } from '@/lib/offline-copy';
import { appDataQuery, isSavedCopy, openAppData } from '@/lib/queries';
import { repository } from '@/lib/repository';

const goalInput = {
  name: 'Emergency fund',
  institution: 'Ally',
  targetAmount: 2500,
  isRecurring: true,
  period: 'month' as const,
};

async function saveCopy() {
  const copy = await repository.load();
  await offlineCopy.save(copy);
  return copy;
}

describe('openAppData', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens on the saved copy without waiting for the API', async () => {
    const copy = await saveCopy();
    const fetchSpy = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal('fetch', fetchSpy);
    const queryClient = new QueryClient();

    await expect(openAppData(queryClient)).resolves.toEqual(copy);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(isSavedCopy(queryClient.getQueryState(appDataQuery.queryKey))).toBe(true);
  });

  it('loads from the API when there is no saved copy', async () => {
    await repository.addGoal(goalInput);
    const queryClient = new QueryClient();

    const data = await openAppData(queryClient);

    expect(data.goals.map((goal) => goal.name)).toEqual(['Emergency fund']);
    expect(isSavedCopy(queryClient.getQueryState(appDataQuery.queryKey))).toBe(false);
  });

  it('loads from the API when storage fails', async () => {
    await saveCopy();
    await repository.addGoal(goalInput);
    vi.spyOn(offlineCopy, 'read').mockRejectedValueOnce(new Error('storage unavailable'));

    const data = await openAppData(new QueryClient());

    expect(data.goals).toHaveLength(1);
  });

  it('keeps data already loaded over the saved copy', async () => {
    await saveCopy();
    await repository.addGoal(goalInput);
    const queryClient = new QueryClient();
    const loaded = await queryClient.query(appDataQuery);

    await expect(openAppData(queryClient)).resolves.toBe(loaded);
  });
});

describe('isSavedCopy', () => {
  it.each([
    ['no query yet', undefined, false],
    ['a query with no data', { data: undefined, dataUpdatedAt: 0 }, false],
    ['the saved copy', { data: {}, dataUpdatedAt: 0 }, true],
    ['data from the API', { data: {}, dataUpdatedAt: 1_733_000_000_000 }, false],
  ])('%s', (_name, state, expected) => {
    expect(isSavedCopy(state)).toBe(expected);
  });
});
