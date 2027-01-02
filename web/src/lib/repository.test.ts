import { onlineManager } from '@tanstack/react-query';

import { offlineCopy } from '@/lib/offline-copy';
import { type GoalInput, repository } from '@/lib/repository';
import { fakeApiFetch } from '@/test/fake-api';

const goalInput: GoalInput = {
  name: 'Emergency fund',
  institution: 'Ally',
  accountType: 'hysa',
  targetAmount: 2500.5,
  isRecurring: true,
  period: 'month',
  autoContributionAmount: 200,
  autoContributionDay: '15',
};

function spyOnRequests() {
  const fetchSpy = vi.fn(fakeApiFetch);
  vi.stubGlobal('fetch', fetchSpy);
  return (index: number) => {
    const [url, init] = fetchSpy.mock.calls[index];
    return {
      url: new URL(url.toString()),
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    };
  };
}

describe('repository', () => {
  beforeEach(async () => {
    await repository.reset();
  });

  it('sends money in cents and reads it back in dollars', async () => {
    const request = spyOnRequests();

    await repository.addGoal(goalInput);
    const data = await repository.load();

    expect(request(0).body).toMatchObject({ targetCents: 250050, autoContributionCents: 20000 });
    expect(data.goals[0]).toMatchObject({ targetAmount: 2500.5, autoContributionAmount: 200 });
  });

  it('sends empty optional fields as null and reads them back as missing', async () => {
    const request = spyOnRequests();

    await repository.addGoal({
      name: 'New laptop',
      institution: '',
      targetAmount: 1800,
      isRecurring: false,
      period: 'month',
    });

    expect(request(0).body).toMatchObject({
      accountType: null,
      autoContributionCents: null,
      autoContributionDay: null,
    });
    const data = await repository.load();
    expect(data.goals[0].accountType).toBeUndefined();
    expect(data.goals[0].autoContributionAmount).toBeUndefined();
  });

  it("sends the user's time zone with changes that depend on what came due", async () => {
    await repository.addGoal(goalInput);
    const { goals } = await repository.load();
    const request = spyOnRequests();
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    await repository.updateGoal({ goalId: goals[0].id, input: goalInput });
    await repository.deleteGoal({ goalId: goals[0].id, removeAssociatedData: false });

    expect(request(0).url.searchParams.get('timeZone')).toBe(timeZone);
    expect(request(1).url.searchParams.get('timeZone')).toBe(timeZone);
  });

  it('ends a goal and resumes it', async () => {
    await repository.addGoal(goalInput);
    const { goals } = await repository.load();
    const request = spyOnRequests();

    await repository.endGoal(goals[0].id);
    expect((await repository.load()).goals[0].endedAt).toEqual(expect.any(String));
    await repository.resumeGoal(goals[0].id);

    expect(request(0).url.searchParams.get('timeZone')).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
    expect((await repository.load()).goals[0].endedAt).toBeUndefined();
  });

  it("loads in the user's time zone", async () => {
    const request = spyOnRequests();

    await repository.load();

    expect(request(0).url.searchParams.get('timeZone')).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
  });

  it('marks onboarding done when the first goal is added', async () => {
    await repository.addGoal(goalInput);

    expect((await repository.load()).settings.hasCompletedOnboarding).toBe(true);
  });

  it('sends only the settings that change, with the rate in basis points', async () => {
    const request = spyOnRequests();

    await repository.updateSettings({ targetSavingsRate: 0.2, incomeAmount: 5000 });

    expect(request(0).body).toEqual({ targetRateBps: 2000, incomeCents: 500000 });
    expect((await repository.load()).settings).toMatchObject({
      targetSavingsRate: 0.2,
      incomeAmount: 5000,
    });
  });

  it('adds a contribution dated in the viewed period', async () => {
    await repository.addGoal(goalInput);
    const { goals } = await repository.load();
    const request = spyOnRequests();

    await repository.addProgress({
      goalId: goals[0].id,
      amount: 125.5,
      view: 'month',
      anchorDate: new Date(2026, 10, 18),
    });

    expect(request(0).body).toEqual({
      amountCents: 12550,
      eventDate: new Date(2026, 10, 1, 12).toISOString(),
    });
  });

  it('changes and deletes a single contribution', async () => {
    await repository.addGoal(goalInput);
    const { goals } = await repository.load();
    const add = (amount: number) =>
      repository.addProgress({
        goalId: goals[0].id,
        amount,
        view: 'one-time',
        anchorDate: new Date(),
      });
    await add(100);
    await add(200);
    const [newest, oldest] = (await repository.load()).progressEvents;

    await repository.updateProgress({ eventId: newest.id, amount: 250.25 });
    await repository.deleteProgress(oldest.id);

    expect((await repository.load()).progressEvents).toEqual([
      expect.objectContaining({ id: newest.id, amount: 250.25 }),
    ]);
  });

  it.each([
    [true, 'false'],
    [false, 'true'],
  ])('asks to keep history when removeAssociatedData is %s', async (removeAssociatedData, keep) => {
    await repository.addGoal(goalInput);
    const { goals } = await repository.load();
    const request = spyOnRequests();

    await repository.deleteGoal({ goalId: goals[0].id, removeAssociatedData });

    expect(request(0).url.searchParams.get('keepHistory')).toBe(keep);
  });

  it('erases all data', async () => {
    await repository.addGoal(goalInput);

    await repository.reset();
    const data = await repository.load();

    expect(data.goals).toEqual([]);
    expect(data.settings.hasCompletedOnboarding).toBe(false);
  });

  describe('offline', () => {
    const goOffline = () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      onlineManager.setOnline(false);
    };

    async function loadAndKeepCopy() {
      await repository.addGoal(goalInput);
      const loaded = await repository.load();
      await vi.waitFor(async () => expect(await offlineCopy.read()).toEqual(loaded));
      return loaded;
    }

    afterEach(() => {
      onlineManager.setOnline(true);
    });

    it('keeps a copy of the last data it loaded', async () => {
      await loadAndKeepCopy();
    });

    it('shows the copy while the device is offline', async () => {
      const loaded = await loadAndKeepCopy();
      goOffline();

      await expect(repository.load()).resolves.toEqual(loaded);
    });

    it('fails when there is no copy yet', async () => {
      goOffline();

      await expect(repository.load()).rejects.toThrow('Failed to fetch');
    });

    it.each([
      ['an error from the API', Response.json({ error: 'internal server error' }, { status: 500 })],
      ['a page that is not JSON', new Response('<!doctype html>', { status: 200 })],
    ])('fails on %s while online instead of showing the copy', async (_name, response) => {
      await loadAndKeepCopy();
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

      await expect(repository.load()).rejects.toThrow();
    });

    it('keeps no copy of a cancelled load', async () => {
      const controller = new AbortController();
      vi.stubGlobal(
        'fetch',
        (input: RequestInfo | URL, init: RequestInit = {}) =>
          new Promise<Response>((resolve, reject) => {
            if (init.signal?.aborted) {
              reject(init.signal.reason);
            }
            init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
            setTimeout(() => resolve(fakeApiFetch(input, init)), 10);
          })
      );

      const loading = repository.load(controller.signal);
      controller.abort();

      await expect(loading).rejects.toThrow();
      expect(await offlineCopy.read()).toBeUndefined();
    });

    it('has no saved copy when storage fails', async () => {
      await loadAndKeepCopy();
      vi.spyOn(offlineCopy, 'read').mockRejectedValueOnce(new Error('storage unavailable'));

      await expect(repository.savedCopy()).resolves.toBeUndefined();
    });

    it('fails changes while offline', async () => {
      await loadAndKeepCopy();
      goOffline();

      await expect(repository.addGoal(goalInput)).rejects.toThrow('Failed to fetch');
    });
  });
});
